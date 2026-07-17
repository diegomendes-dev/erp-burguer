const express = require("express");
const cors = require("cors");
const path = require("path");
const { PrismaClient } = require("@prisma/client");
const http = require("http"); // Necessário para o Socket.io
const { Server } = require("socket.io"); // Biblioteca do WebSocket

const app = express();
const prisma = new PrismaClient();
const port = 3000;

app.use(cors());
app.use(express.json());

// --- CONFIGURAÇÃO DO SOCKET.IO (TEMPO REAL) ---
const server = http.createServer(app); // Cria servidor HTTP
const io = new Server(server, {
  cors: {
    origin: "*", // Permite conexão de qualquer lugar (frontend)
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log("⚡ Cliente conectado no Socket:", socket.id);
});

// --- FUNÇÃO AUXILIAR PARA "DIA COMERCIAL" ---
const getBusinessDayRange = (inicio, fim) => {
  let dInicio, dFim;
  if (inicio && fim) {
    dInicio = new Date(`${inicio}T06:00:00`);
    dFim = new Date(`${fim}T06:00:00`);
    dFim.setDate(dFim.getDate() + 1);
  } else {
    dFim = new Date();
    dFim.setHours(6, 0, 0, 0);
    if (new Date().getHours() < 6) dFim.setDate(dFim.getDate());
    else dFim.setDate(dFim.getDate() + 1);
    dInicio = new Date(dFim);
    dInicio.setDate(dInicio.getDate() - 7);
  }
  return { dInicio, dFim };
};

// --- 1. CONFIGURAÇÕES E BACKUP ---
app.get("/sistema/backup", (req, res) => {
  const file = path.join(__dirname, "banco.db");
  res.download(
    file,
    `backup_burger_${new Date().toISOString().split("T")[0]}.db`,
  );
});

app.get("/config", async (req, res) => {
  const conf = await prisma.configLoja.findFirst();
  res.json(conf || { metaDiaria: 1000 });
});

app.post("/config", async (req, res) => {
  const { nomeLoja, telefoneLoja, taxaPadrao, metaDiaria } = req.body;
  const existe = await prisma.configLoja.findFirst();
  const dados = {
    nomeLoja,
    telefoneLoja,
    taxaPadrao: parseFloat(taxaPadrao || 0),
    metaDiaria: parseFloat(metaDiaria || 0),
  };
  if (existe) {
    await prisma.configLoja.update({ where: { id: existe.id }, data: dados });
  } else {
    await prisma.configLoja.create({ data: dados });
  }
  res.json({ success: true });
});

// --- 2. PEDIDOS (AGORA COM SOCKET.IO) ---
app.post("/pedidos", async (req, res) => {
  const {
    clienteNome,
    telefone,
    endereco,
    tipoEntrega,
    pagamento,
    itens,
    total,
    valorTaxa,
    desconto,
    observacaoPedido,
  } = req.body;

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      const novoPedido = await tx.pedido.create({
        data: {
          clienteNome,
          telefone,
          endereco,
          tipoEntrega,
          pagamento,
          total: parseFloat(total),
          valorTaxa: parseFloat(valorTaxa || 0),
          desconto: parseFloat(desconto || 0),
          observacaoPedido,
          status: "PENDENTE",
          itens: {
            create: itens.map((item) => ({
              produtoId: item.produtoId,
              quantidade: item.quantidade || 1,
              precoTotal: item.precoTotal || 0,
              observacao: item.observacao || "",
              adicionaisDescricao: item.adicionaisDescricao || "",
              adicionaisIds: Array.isArray(item.adicionais)
                ? item.adicionais.join(",")
                : "",
            })),
          },
        },
      });

      if (telefone) {
        const cli = await tx.cliente.findUnique({ where: { telefone } });
        if (cli) {
          await tx.cliente.update({
            where: { telefone },
            data: {
              ultimaCompra: new Date(),
              qtdPedidos: { increment: 1 },
              endereco: endereco || cli.endereco,
              nome: clienteNome,
            },
          });
        } else {
          await tx.cliente.create({
            data: { nome: clienteNome, telefone, endereco, qtdPedidos: 1 },
          });
        }
      }

      // Baixa de Estoque
      for (const item of itens) {
        const produto = await tx.produto.findUnique({
          where: { id: item.produtoId },
          include: { fichas: true },
        });
        if (produto && produto.fichas.length > 0) {
          const qtdVendida = item.quantidade || 1;
          for (const ficha of produto.fichas) {
            await tx.ingrediente.update({
              where: { id: ficha.ingredienteId },
              data: {
                quantidade: { decrement: ficha.quantidade * qtdVendida },
              },
            });
          }
        }
      }
      return novoPedido;
    });

    // 🔥 O SEGREDO: AVISA TODO MUNDO QUE TEM PEDIDO NOVO!
    io.emit("novo-pedido", resultado);

    res.json(resultado);
  } catch (error) {
    console.error("Erro Pedido:", error);
    res.status(500).json({ error: "Erro ao processar venda." });
  }
});

app.get("/pedidos/pendentes", async (req, res) => {
  const pedidos = await prisma.pedido.findMany({
    where: { status: "PENDENTE" },
    include: { itens: { include: { produto: true } } },
    orderBy: { dataHora: "asc" },
  });
  res.json(pedidos);
});

app.get("/pedidos/historico", async (req, res) => {
  const { inicio, fim } = req.query;
  const { dInicio, dFim } = getBusinessDayRange(inicio, fim);
  const pedidos = await prisma.pedido.findMany({
    where: { dataHora: { gte: dInicio, lte: dFim } },
    include: { itens: { include: { produto: true } } },
    orderBy: { id: "desc" },
  });
  res.json(pedidos);
});

app.get("/pedidos/concluidos-hoje", async (req, res) => {
  const hoje = new Date();
  if (hoje.getHours() < 6) hoje.setDate(hoje.getDate() - 1);
  hoje.setHours(6, 0, 0, 0);
  const pedidos = await prisma.pedido.findMany({
    where: { status: "CONCLUIDO", dataHora: { gte: hoje } },
    include: { itens: { include: { produto: true } } },
    orderBy: { id: "desc" },
  });
  res.json(pedidos);
});

app.patch("/pedidos/:id/concluir", async (req, res) => {
  const id = parseInt(req.params.id);
  const pedido = await prisma.pedido.findUnique({ where: { id } });
  if (!pedido) return res.status(404).json({ error: "Pedido não encontrado" });

  if (pedido.status !== "CONCLUIDO") {
    await prisma.$transaction([
      prisma.pedido.update({ where: { id }, data: { status: "CONCLUIDO" } }),
      prisma.financeiro.create({
        data: {
          tipo: "ENTRADA",
          descricao: `Venda #${pedido.id} - ${pedido.clienteNome}`,
          valor: pedido.total,
          categoria: "Venda",
        },
      }),
    ]);
    io.emit("atualizacao-cozinha"); // Avisa pra atualizar a lista
  }
  res.json({ success: true });
});

app.patch("/pedidos/:id/cancelar", async (req, res) => {
  await prisma.pedido.update({
    where: { id: parseInt(req.params.id) },
    data: { status: "CANCELADO" },
  });
  io.emit("atualizacao-cozinha");
  res.json({ success: true });
});

app.patch("/pedidos/:id/undo", async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.financeiro.deleteMany({
    where: { descricao: { startsWith: `Venda #${id}` } },
  });
  await prisma.pedido.update({ where: { id }, data: { status: "PENDENTE" } });
  io.emit("atualizacao-cozinha");
  res.json({ success: true });
});

// --- 3. PRODUTOS E ESTOQUE ---
app.get("/produtos", async (req, res) => {
  const p = await prisma.produto.findMany();
  res.json(p);
});
app.post("/produtos", async (req, res) => {
  const { nome, preco, categoria } = req.body;
  const p = await prisma.produto.create({
    data: { nome, preco: parseFloat(preco), categoria, disponivel: true },
  });
  res.json(p);
});
app.patch("/produtos/:id/toggle", async (req, res) => {
  const p = await prisma.produto.findUnique({
    where: { id: parseInt(req.params.id) },
  });
  await prisma.produto.update({
    where: { id: parseInt(req.params.id) },
    data: { disponivel: !p.disponivel },
  });
  res.json({ success: true });
});
app.delete("/produtos/:id", async (req, res) => {
  await prisma.produto.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ success: true });
});

app.get("/estoque", async (req, res) => {
  const i = await prisma.ingrediente.findMany({ orderBy: { nome: "asc" } });
  res.json(i);
});
app.post("/estoque/entrada", async (req, res) => {
  const { ingredienteId, quantidade, custo } = req.body;
  const ing = await prisma.ingrediente.findUnique({
    where: { id: parseInt(ingredienteId) },
  });
  const valorEstoque = ing.quantidade * ing.custoUnitario;
  const novoCusto =
    (valorEstoque + parseFloat(custo)) /
    (ing.quantidade + parseFloat(quantidade));
  await prisma.ingrediente.update({
    where: { id: parseInt(ingredienteId) },
    data: {
      quantidade: { increment: parseFloat(quantidade) },
      custoUnitario: novoCusto || ing.custoUnitario,
    },
  });
  if (custo > 0)
    await prisma.financeiro.create({
      data: {
        tipo: "SAIDA",
        descricao: `Compra Estoque: ${ing.nome}`,
        valor: parseFloat(custo),
        categoria: "Estoque",
      },
    });
  res.json({ success: true });
});
app.post("/estoque/ajuste", async (req, res) => {
  const { ingredienteId, quantidade } = req.body;
  await prisma.ingrediente.update({
    where: { id: parseInt(ingredienteId) },
    data: { quantidade: { increment: parseFloat(quantidade) } },
  });
  res.json({ success: true });
});
app.post("/ingredientes", async (req, res) => {
  const i = await prisma.ingrediente.create({ data: req.body });
  res.json(i);
});
app.put("/ingredientes/:id", async (req, res) => {
  await prisma.ingrediente.update({
    where: { id: parseInt(req.params.id) },
    data: req.body,
  });
  res.json({ success: true });
});
app.delete("/ingredientes/:id", async (req, res) => {
  try {
    await prisma.ingrediente.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: "Erro" });
  }
});

app.get("/produtos/:id/ficha", async (req, res) => {
  const fichas = await prisma.fichaTecnica.findMany({
    where: { produtoId: parseInt(req.params.id) },
    include: { ingrediente: true },
  });
  let custo = 0;
  const dados = fichas.map((f) => {
    custo += f.quantidade * f.ingrediente.custoUnitario;
    return { ...f, nome: f.ingrediente.nome, unidade: f.ingrediente.unidade };
  });
  res.json({ ingredientes: dados, custoEstimado: custo });
});
app.post("/produtos/ficha", async (req, res) => {
  await prisma.fichaTecnica.create({
    data: {
      produtoId: parseInt(req.body.produtoId),
      ingredienteId: parseInt(req.body.ingredienteId),
      quantidade: parseFloat(req.body.quantidade),
    },
  });
  res.json({ success: true });
});
app.delete("/produtos/ficha/:id", async (req, res) => {
  await prisma.fichaTecnica.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ success: true });
});

// --- 4. FINANCEIRO & CAIXA ---
app.get("/contas-pagar", async (req, res) => {
  const c = await prisma.contaPagar.findMany({
    orderBy: { vencimento: "asc" },
  });
  res.json(c);
});
app.post("/contas-pagar", async (req, res) => {
  const { descricao, valor, vencimento, categoria } = req.body;
  const n = await prisma.contaPagar.create({
    data: {
      descricao,
      valor: parseFloat(valor),
      vencimento: new Date(vencimento),
      categoria,
      status: "PENDENTE",
    },
  });
  res.json(n);
});
app.post("/contas-pagar/:id/pagar", async (req, res) => {
  const c = await prisma.contaPagar.findUnique({
    where: { id: parseInt(req.params.id) },
  });
  if (!c || c.status === "PAGO") return res.status(400).json({ error: "Erro" });
  await prisma.contaPagar.update({
    where: { id: c.id },
    data: { status: "PAGO", dataPagamento: new Date() },
  });
  await prisma.financeiro.create({
    data: {
      tipo: "SAIDA",
      descricao: `Pagto Conta: ${c.descricao}`,
      valor: c.valor,
      categoria: c.categoria,
    },
  });
  res.json({ success: true });
});
app.delete("/contas-pagar/:id", async (req, res) => {
  await prisma.contaPagar.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ success: true });
});

app.get("/financeiro/fechamento-dia", async (req, res) => {
  const hoje = new Date();
  if (hoje.getHours() < 6) hoje.setDate(hoje.getDate() - 1);
  hoje.setHours(6, 0, 0, 0);
  const financas = await prisma.financeiro.findMany({
    where: { dataHora: { gte: hoje } },
  });
  const entradas = financas
    .filter((f) => f.tipo === "ENTRADA")
    .reduce((a, b) => a + b.valor, 0);
  const saidas = financas
    .filter((f) => f.tipo === "SAIDA")
    .reduce((a, b) => a + b.valor, 0);
  res.json({
    Total: entradas,
    Saidas: saidas,
    SaldoFinal: entradas - saidas,
    Qtd: financas.filter((f) => f.categoria === "Venda").length,
  });
});

app.get("/caixa/status", async (req, res) => {
  const ultimo = await prisma.caixa.findFirst({ orderBy: { id: "desc" } });
  if (!ultimo || ultimo.status === "FECHADO") {
    res.json({ status: "FECHADO", saldoAtual: 0 });
  } else {
    const entradas = await prisma.financeiro.aggregate({
      where: { dataHora: { gte: ultimo.dataAbertura }, tipo: "ENTRADA" },
      _sum: { valor: true },
    });
    const saidas = await prisma.financeiro.aggregate({
      where: { dataHora: { gte: ultimo.dataAbertura }, tipo: "SAIDA" },
      _sum: { valor: true },
    });
    const saldoAtual =
      ultimo.saldoInicial +
      (entradas._sum.valor || 0) -
      (saidas._sum.valor || 0);
    res.json({ status: "ABERTO", dados: ultimo, saldoAtual });
  }
});
app.post("/caixa/abrir", async (req, res) => {
  const n = await prisma.caixa.create({
    data: { saldoInicial: parseFloat(req.body.saldoInicial), status: "ABERTO" },
  });
  res.json(n);
});
app.post("/caixa/fechar", async (req, res) => {
  const { saldoInformado, observacao } = req.body;
  const caixaAtual = await prisma.caixa.findFirst({
    where: { status: "ABERTO" },
  });
  const entradas = await prisma.financeiro.aggregate({
    where: { dataHora: { gte: caixaAtual.dataAbertura }, tipo: "ENTRADA" },
    _sum: { valor: true },
  });
  const saidas = await prisma.financeiro.aggregate({
    where: { dataHora: { gte: caixaAtual.dataAbertura }, tipo: "SAIDA" },
    _sum: { valor: true },
  });
  const saldoSistema =
    caixaAtual.saldoInicial +
    (entradas._sum.valor || 0) -
    (saidas._sum.valor || 0);
  const f = await prisma.caixa.update({
    where: { id: caixaAtual.id },
    data: {
      dataFechamento: new Date(),
      saldoFinal: parseFloat(saldoInformado),
      saldoSistema,
      diferenca: parseFloat(saldoInformado) - saldoSistema,
      status: "FECHADO",
      observacao,
    },
  });
  res.json(f);
});
app.get("/caixa/historico", async (req, res) => {
  const c = await prisma.caixa.findMany({ orderBy: { id: "desc" }, take: 10 });
  res.json(c);
});
app.post("/financeiro/despesa", async (req, res) => {
  await prisma.financeiro.create({
    data: {
      tipo: "SAIDA",
      descricao: req.body.descricao,
      valor: parseFloat(req.body.valor),
      categoria: "Sangria",
    },
  });
  res.json({ success: true });
});
app.get("/financeiro/extrato", async (req, res) => {
  const { inicio, fim } = req.query;
  const { dInicio, dFim } = getBusinessDayRange(inicio, fim);
  const i = await prisma.financeiro.findMany({
    where: { dataHora: { gte: dInicio, lte: dFim } },
    orderBy: { dataHora: "desc" },
  });
  res.json({ extrato: i });
});

app.get("/relatorios/financeiro/fluxo", async (req, res) => {
  const { inicio, fim } = req.query;
  const { dInicio, dFim } = getBusinessDayRange(inicio, fim);
  try {
    const dados = await prisma.financeiro.findMany({
      where: { dataHora: { gte: dInicio, lte: dFim } },
      orderBy: { dataHora: "asc" },
    });
    const ag = {};
    dados.forEach((d) => {
      let dataRef = new Date(d.dataHora);
      if (dataRef.getHours() < 6) dataRef.setDate(dataRef.getDate() - 1);
      const dataStr = dataRef.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
      });
      if (!ag[dataStr]) ag[dataStr] = { data: dataStr, entradas: 0, saidas: 0 };
      if (d.tipo === "ENTRADA") ag[dataStr].entradas += d.valor;
      else ag[dataStr].saidas += d.valor;
    });
    res.json(Object.values(ag));
  } catch (e) {
    res.json([]);
  }
});
app.get("/relatorios/financeiro/pagamentos", async (req, res) => {
  const { inicio, fim } = req.query;
  const { dInicio, dFim } = getBusinessDayRange(inicio, fim);
  try {
    const agrupado = await prisma.pedido.groupBy({
      by: ["pagamento"],
      where: {
        status: { not: "CANCELADO" },
        dataHora: { gte: dInicio, lte: dFim },
      },
      _count: { _all: true },
      _sum: { total: true },
    });
    res.json(
      agrupado.map((r) => ({
        pagamento: r.pagamento || "N/A",
        qtd: r._count._all,
        valor: r._sum.total || 0,
      })),
    );
  } catch (e) {
    res.json([]);
  }
});
app.get("/relatorios/top-vendas", async (req, res) => {
  try {
    const r =
      await prisma.$queryRaw`SELECT p.nome as nomeProduto, SUM(ip.quantidade) as qtd FROM ItemPedido ip JOIN Produto p ON ip.produtoId = p.id JOIN Pedido ped ON ip.pedidoId = ped.id WHERE ped.status = 'CONCLUIDO' GROUP BY p.nome ORDER BY qtd DESC LIMIT 5`;
    res.json(
      r.map((x) => ({ nomeProduto: x.nomeProduto, qtd: Number(x.qtd || 0) })),
    );
  } catch (e) {
    res.json([]);
  }
});
app.get("/relatorios/categorias", async (req, res) => {
  try {
    const r =
      await prisma.$queryRaw`SELECT p.categoria, SUM(ip.precoTotal) as totalFaturado FROM ItemPedido ip JOIN Produto p ON ip.produtoId = p.id JOIN Pedido ped ON ip.pedidoId = ped.id WHERE ped.status = 'CONCLUIDO' GROUP BY p.categoria`;
    res.json(
      r.map((x) => ({
        categoria: x.categoria || "Sem Categoria",
        totalFaturado: Number(x.totalFaturado || 0),
      })),
    );
  } catch (e) {
    res.json([]);
  }
});

app.get("/adicionais", async (req, res) => {
  const a = await prisma.adicional.findMany();
  res.json(a);
});
app.get("/clientes/busca/:telefone", async (req, res) => {
  const c = await prisma.cliente.findUnique({
    where: { telefone: req.params.telefone },
  });
  res.json(c || {});
});
app.get("/clientes", async (req, res) => {
  const c = await prisma.cliente.findMany({
    orderBy: { ultimaCompra: "desc" },
  });
  res.json(c);
});

app.use(express.static(path.join(__dirname, "../frontend/dist")));
app.get(/.*/, (req, res) =>
  res.sendFile(path.join(__dirname, "../frontend/dist", "index.html")),
);

// MUDANÇA FINAL: Agora usamos 'server.listen' em vez de 'app.listen'
server.listen(port, () => console.log(`🔥 Server Socket.IO na porta ${port}`));
