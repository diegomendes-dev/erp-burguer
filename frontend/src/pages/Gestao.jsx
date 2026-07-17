import React, { useState, useEffect } from "react";
import axios from "axios";
import "./Gestao.css";

export default function Gestao({ balanco, estoque, produtos, actions }) {
  const [aba, setAba] = useState("dashboard");

  // DADOS GERAIS
  const [extrato, setExtrato] = useState([]);
  const [historicoPedidos, setHistoricoPedidos] = useState([]);
  const [pedidoExpandido, setPedidoExpandido] = useState(null);
  const [filtroData, setFiltroData] = useState({ inicio: "", fim: "" });
  const [resumoFin, setResumoFin] = useState({
    entradas: 0,
    saidas: 0,
    saldo: 0,
  });
  const [listaClientes, setListaClientes] = useState([]);

  // DASHBOARD BI (GRÁFICOS)
  const [topVendas, setTopVendas] = useState([]);
  const [catPerformance, setCatPerformance] = useState([]);

  // PRODUTOS
  const [editandoProd, setEditandoProd] = useState(null);
  const [fichaTecnica, setFichaTecnica] = useState([]);
  const [custoEstimado, setCustoEstimado] = useState(0);
  const [novoProd, setNovoProd] = useState({
    nome: "",
    preco: "",
    categoria: "Lanches",
  });

  // ESTOQUE
  const [movimentacao, setMovimentacao] = useState({
    id: "",
    qtd: "",
    custo: "",
  });
  const [tipoAjuste, setTipoAjuste] = useState("ENTRADA");
  const [editandoIngrediente, setEditandoIngrediente] = useState(null);
  const [novoIngrediente, setNovoIngrediente] = useState({
    nome: "",
    unidade: "un",
  });

  // CONFIGURAÇÕES DA LOJA
  const [configLoja, setConfigLoja] = useState({
    nomeLoja: "",
    telefoneLoja: "",
    enderecoLoja: "",
    taxaPadrao: "",
    impressoraWidth: "58mm",
  });

  // CAIXA
  const [despesa, setDespesa] = useState({ desc: "", valor: "" });

  useEffect(() => {
    if (aba === "clientes") carregarClientes();
    if (aba === "financeiro") carregarExtrato();
    if (aba === "pedidos") carregarHistoricoPedidos();
    if (aba === "dashboard") {
      carregarTopVendas();
      carregarCatPerformance();
    }
    if (aba === "config") carregarConfig();
  }, [aba, filtroData]);

  // --- LOADERS ---
  const carregarClientes = async () => {
    try {
      const res = await axios.get("http://localhost:3000/clientes");
      setListaClientes(res.data);
    } catch (e) {}
  };
  const carregarConfig = async () => {
    try {
      const res = await axios.get("http://localhost:3000/config");
      setConfigLoja(res.data);
    } catch (e) {}
  };
  const carregarExtrato = async () => {
    try {
      let url = `http://localhost:3000/financeiro/extrato?`;
      if (filtroData.inicio) url += `inicio=${filtroData.inicio}&`;
      if (filtroData.fim) url += `fim=${filtroData.fim}`;
      const res = await axios.get(url);
      setExtrato(res.data.extrato);
      setResumoFin(res.data.resumo);
    } catch (e) {}
  };
  const carregarHistoricoPedidos = async () => {
    try {
      let url = `http://localhost:3000/pedidos/historico?`;
      if (filtroData.inicio) url += `inicio=${filtroData.inicio}&`;
      if (filtroData.fim) url += `fim=${filtroData.fim}`;
      const res = await axios.get(url);
      setHistoricoPedidos(res.data);
    } catch (e) {}
  };
  const carregarTopVendas = async () => {
    try {
      const res = await axios.get(
        "http://localhost:3000/relatorios/top-vendas"
      );
      setTopVendas(res.data);
    } catch (e) {}
  };
  const carregarCatPerformance = async () => {
    try {
      const res = await axios.get(
        "http://localhost:3000/relatorios/categorias"
      );
      setCatPerformance(res.data);
    } catch (e) {}
  };
  const carregarFicha = async (idProduto) => {
    try {
      const res = await axios.get(
        `http://localhost:3000/produtos/${idProduto}/ficha`
      );
      setFichaTecnica(res.data.ingredientes);
      setCustoEstimado(res.data.custoEstimado || 0);
    } catch (e) {}
  };

  // --- ACTIONS ---

  // EXPORTAR EXCEL
  const baixarExcel = () => {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "Data;Tipo;Descricao;Valor\n";

    extrato.forEach((row) => {
      const data = new Date(row.dataHora).toLocaleDateString();
      const valor = row.valor.toFixed(2).replace(".", ",");
      csvContent += `${data};${row.tipo};${row.descricao};${valor}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `financeiro_${new Date().toLocaleDateString()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const salvarConfig = async () => {
    await axios.post("http://localhost:3000/config", configLoja);
    alert("Configurações Salvas!");
  };
  const baixarBackup = () => {
    window.open("http://localhost:3000/sistema/backup", "_blank");
  };
  const salvarProduto = async () => {
    if (!novoProd.nome || !novoProd.preco) return alert("Preencha dados");
    await actions.criarProduto(novoProd);
    setNovoProd({ nome: "", preco: "", categoria: "Lanches" });
    alert("Salvo!");
  };
  const toggleDisponibilidade = async (id) => {
    try {
      await axios.patch(`http://localhost:3000/produtos/${id}/toggle`);
      window.location.reload();
    } catch (e) {}
  };

  // AJUSTE DE ESTOQUE
  const realizarAjusteEstoque = async () => {
    if (!movimentacao.id || !movimentacao.qtd) return alert("Preencha");
    if (tipoAjuste === "ENTRADA")
      await actions.entradaEstoque(
        movimentacao.id,
        movimentacao.qtd,
        movimentacao.custo
      );
    else
      await axios.post("http://localhost:3000/estoque/ajuste", {
        ingredienteId: movimentacao.id,
        quantidade: parseFloat(movimentacao.qtd) * -1,
        motivo: "Quebra",
      });
    alert("Ok!");
    window.location.reload();
  };

  const criarIngrediente = async () => {
    if (!novoIngrediente.nome) return;
    await axios.post("http://localhost:3000/ingredientes", novoIngrediente);
    window.location.reload();
  };
  const salvarEdicaoIngrediente = async () => {
    if (!editandoIngrediente) return;
    await axios.put(
      `http://localhost:3000/ingredientes/${editandoIngrediente.id}`,
      editandoIngrediente
    );
    window.location.reload();
  };
  const deletarIngrediente = async (id) => {
    if (!window.confirm("Certeza?")) return;
    try {
      await axios.delete(`http://localhost:3000/ingredientes/${id}`);
      window.location.reload();
    } catch (e) {
      alert(e.response?.data?.error);
    }
  };
  const addIngredienteReceita = async (ingId, qtd) => {
    if (!editandoProd) return;
    await axios.post("http://localhost:3000/produtos/ficha", {
      produtoId: editandoProd.id,
      ingredienteId: ingId,
      quantidade: parseFloat(qtd),
    });
    carregarFicha(editandoProd.id);
  };
  const removeIngredienteReceita = async (idFicha) => {
    await axios.delete(`http://localhost:3000/produtos/ficha/${idFicha}`);
    if (editandoProd) carregarFicha(editandoProd.id);
  };

  return (
    <div className="gestao-wrapper">
      <div className="gestao-header">
        <h2>Painel Administrativo</h2>
        <div style={{ color: "#777" }}>ERP Burger 1.0</div>
      </div>

      <div className="tabs-container">
        {[
          "dashboard",
          "pedidos",
          "cardapio",
          "estoque",
          "financeiro",
          "clientes",
          "config",
        ].map((t) => (
          <button
            key={t}
            className={`tab-item ${aba === t ? "active" : ""}`}
            onClick={() => setAba(t)}
          >
            {t === "config"
              ? "⚙️ Configurações"
              : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* 1. DASHBOARD COMPLETO */}
      {aba === "dashboard" && (
        <div className="anime-fade">
          {/* CARDS DE KPI (TOPO) */}
          <div className="kpi-grid">
            <div className="kpi-box blue">
              <h4>Faturamento</h4>
              <div className="val">R$ {balanco.Total?.toFixed(2)}</div>
            </div>
            <div className="kpi-box red">
              <h4>Despesas</h4>
              <div className="val">R$ {balanco.Saidas?.toFixed(2)}</div>
            </div>
            <div className="kpi-box green">
              <h4>Saldo Caixa</h4>
              <div className="val">R$ {balanco.SaldoFinal?.toFixed(2)}</div>
            </div>
          </div>

          <div className="row-split">
            {/* LADO ESQUERDO: GRÁFICOS */}
            <div className="col-left">
              <div className="chart-container">
                <h4 style={{ marginTop: 0, marginBottom: 15 }}>
                  🏆 Top Produtos (30d)
                </h4>
                {topVendas.length === 0 && (
                  <p style={{ color: "#999" }}>Sem dados de vendas ainda.</p>
                )}
                {topVendas.map((item, idx) => (
                  <div key={idx} className="bar-row">
                    <div className="bar-label">{item.nomeProduto}</div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(item.qtd / topVendas[0].qtd) * 100}%`,
                        }}
                      >
                        {item.qtd}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="chart-container" style={{ marginTop: 20 }}>
                <h4 style={{ marginTop: 0, marginBottom: 10 }}>
                  📊 Performance por Categoria
                </h4>
                {catPerformance.map((c, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderBottom: "1px dashed #eee",
                      padding: "5px 0",
                    }}
                  >
                    <span>{c.categoria}</span>
                    <strong>R$ {c.totalFaturado.toFixed(2)}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* LADO DIREITO: OPERAÇÃO DE CAIXA */}
            <div className="col-right">
              <div className="pro-form">
                <h4 style={{ marginTop: 0 }}>Movimentação de Gaveta</h4>

                {/* ENTRADA (TROCO) */}
                <label
                  style={{
                    color: "green",
                    fontWeight: "bold",
                    fontSize: "0.9rem",
                  }}
                >
                  💰 Entrada / Fundo de Troco
                </label>
                <div style={{ display: "flex", gap: 10, marginBottom: 15 }}>
                  <input
                    className="input-pro"
                    placeholder="Ex: Troco Inicial"
                    id="sup_desc"
                  />
                  <input
                    className="input-pro"
                    type="number"
                    placeholder="R$"
                    id="sup_valor"
                    style={{ width: 80 }}
                  />
                  <button
                    className="btn-action green"
                    onClick={() => {
                      const d =
                        document.getElementById("sup_desc").value ||
                        "Fundo de Troco";
                      const v = document.getElementById("sup_valor").value;
                      if (v) {
                        // Lança como SUPRIMENTO (Entrada)
                        axios.post("http://localhost:3000/financeiro/despesa", {
                          descricao: d,
                          valor: v,
                          tipo_lancamento: "SUPRIMENTO",
                        });
                        alert("Entrada lançada!");
                        window.location.reload();
                      }
                    }}
                  >
                    +
                  </button>
                </div>

                {/* SAÍDA (SANGRIA) */}
                <label
                  style={{
                    color: "#dc3545",
                    fontWeight: "bold",
                    fontSize: "0.9rem",
                  }}
                >
                  💸 Sangria / Retirada
                </label>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    className="input-pro"
                    placeholder="Desc. (Gás, Mercado)"
                    value={despesa.desc}
                    onChange={(e) =>
                      setDespesa({ ...despesa, desc: e.target.value })
                    }
                  />
                  <input
                    className="input-pro"
                    type="number"
                    placeholder="R$"
                    value={despesa.valor}
                    onChange={(e) =>
                      setDespesa({ ...despesa, valor: e.target.value })
                    }
                    style={{ width: 80 }}
                  />
                  <button
                    className="btn-action red"
                    onClick={() => {
                      actions.lancarDespesa(despesa);
                      setDespesa({ desc: "", valor: "" });
                    }}
                  >
                    -
                  </button>
                </div>
              </div>

              <button
                className="btn-action outline"
                style={{ width: "100%", marginTop: 10 }}
                onClick={actions.fecharCaixa}
              >
                🔒 Fechar Caixa do Dia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. PEDIDOS */}
      {aba === "pedidos" && (
        <div className="anime-fade">
          <div className="pro-form" style={{ display: "flex", gap: 15 }}>
            <input
              type="date"
              className="input-pro"
              value={filtroData.inicio}
              onChange={(e) =>
                setFiltroData({ ...filtroData, inicio: e.target.value })
              }
            />
            <input
              type="date"
              className="input-pro"
              value={filtroData.fim}
              onChange={(e) =>
                setFiltroData({ ...filtroData, fim: e.target.value })
              }
            />
            <button
              className="btn-action outline"
              onClick={() => {
                setFiltroData({ inicio: "", fim: "" });
              }}
            >
              Filtrar
            </button>
          </div>
          <div className="table-pro-wrapper">
            <table className="table-pro">
              <thead>
                <tr>
                  <th>#ID</th>
                  <th>Hora</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {historicoPedidos.map((p) => (
                  <React.Fragment key={p.id}>
                    <tr
                      className="order-row"
                      onClick={() =>
                        setPedidoExpandido(
                          pedidoExpandido === p.id ? null : p.id
                        )
                      }
                    >
                      <td>#{p.id}</td>
                      <td>
                        {new Date(p.dataHora)
                          .toLocaleTimeString()
                          .substring(0, 5)}
                      </td>
                      <td>{p.clienteNome}</td>
                      <td>{p.tipoEntrega}</td>
                      <td style={{ fontWeight: "bold" }}>
                        R$ {p.total.toFixed(2)}
                      </td>
                    </tr>
                    {pedidoExpandido === p.id && (
                      <tr>
                        <td
                          colSpan="5"
                          style={{ background: "#f9f9f9", padding: 20 }}
                        >
                          <h5>Itens:</h5>
                          {p.itens.map((i, idx) => (
                            <div key={idx}>
                              {i.quantidade}x {i.nomeProduto}{" "}
                              <span style={{ float: "right" }}>
                                R$ {i.precoTotal.toFixed(2)}
                              </span>
                            </div>
                          ))}
                          <div style={{ marginTop: 10 }}>
                            Endereço: {p.endereco} | Pagamento: {p.pagamento}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. CARDÁPIO */}
      {aba === "cardapio" && (
        <div className="anime-fade row-split">
          <div className="col-left">
            <div className="pro-form">
              <h4 style={{ marginTop: 0 }}>Novo Produto</h4>
              <input
                className="input-pro"
                style={{ marginBottom: 10 }}
                value={novoProd.nome}
                onChange={(e) =>
                  setNovoProd({ ...novoProd, nome: e.target.value })
                }
                placeholder="Nome"
              />
              <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                <input
                  className="input-pro"
                  type="number"
                  value={novoProd.preco}
                  onChange={(e) =>
                    setNovoProd({ ...novoProd, preco: e.target.value })
                  }
                  placeholder="Preço"
                />
                <select
                  className="select-pro"
                  value={novoProd.categoria}
                  onChange={(e) =>
                    setNovoProd({ ...novoProd, categoria: e.target.value })
                  }
                >
                  <option>Lanches</option>
                  <option>Bebidas</option>
                  <option>Porções</option>
                  <option>Sobremesas</option>
                </select>
              </div>
              <button
                className="btn-action green"
                style={{ width: "100%" }}
                onClick={salvarProduto}
              >
                Salvar
              </button>
            </div>
          </div>
          <div className="col-right">
            <div className="table-pro-wrapper">
              <div style={{ maxHeight: 500, overflowY: "auto" }}>
                <table className="table-pro">
                  <thead>
                    <tr>
                      <th>Ativo</th>
                      <th>Produto</th>
                      <th>Preço</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {produtos.map((p) => (
                      <React.Fragment key={p.id}>
                        <tr
                          style={{
                            background:
                              editandoProd?.id === p.id
                                ? "#fff8e1"
                                : "transparent",
                          }}
                        >
                          <td style={{ width: 50 }}>
                            <label className="toggle-switch">
                              <input
                                type="checkbox"
                                checked={!!p.disponivel}
                                onChange={() => toggleDisponibilidade(p.id)}
                              />
                              <span className="slider"></span>
                            </label>
                          </td>
                          <td>
                            <strong>{p.nome}</strong>
                          </td>
                          <td>R$ {p.preco.toFixed(2)}</td>
                          <td>
                            <button
                              className="btn-action outline"
                              style={{ padding: "2px 8px" }}
                              onClick={() => {
                                setEditandoProd(p);
                                carregarFicha(p.id);
                              }}
                            >
                              ⚙️
                            </button>
                            <button
                              className="btn-action red"
                              style={{ padding: "2px 8px", marginLeft: 5 }}
                              onClick={() => actions.deletarProduto(p.id)}
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                        {editandoProd?.id === p.id && (
                          <tr>
                            <td colSpan="4" style={{ padding: 0 }}>
                              <div className="receita-editor">
                                <h4>
                                  📝 Ficha Técnica: {p.nome}{" "}
                                  <span
                                    style={{
                                      float: "right",
                                      fontSize: "0.8rem",
                                    }}
                                  >
                                    Lucro: R${" "}
                                    {(p.preco - custoEstimado).toFixed(2)}
                                  </span>
                                </h4>
                                <div
                                  style={{
                                    display: "flex",
                                    gap: 5,
                                    marginBottom: 10,
                                  }}
                                >
                                  <select
                                    id="ing_sel"
                                    className="select-pro"
                                    style={{ flex: 2 }}
                                  >
                                    {estoque.map((i) => (
                                      <option key={i.id} value={i.id}>
                                        {i.nome}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    id="ing_qtd"
                                    className="input-pro"
                                    placeholder="Qtd"
                                    style={{ flex: 1 }}
                                  />
                                  <button
                                    className="btn-action green"
                                    onClick={() => {
                                      addIngredienteReceita(
                                        document.getElementById("ing_sel")
                                          .value,
                                        document.getElementById("ing_qtd").value
                                      );
                                    }}
                                  >
                                    +
                                  </button>
                                </div>
                                <ul style={{ padding: 0, listStyle: "none" }}>
                                  {fichaTecnica.map((ft) => (
                                    <li
                                      key={ft.id}
                                      style={{
                                        borderBottom: "1px dashed #eee",
                                        padding: "5px 0",
                                      }}
                                    >
                                      {ft.quantidade} {ft.unidade} de {ft.nome}{" "}
                                      <span
                                        style={{
                                          float: "right",
                                          color: "red",
                                          cursor: "pointer",
                                        }}
                                        onClick={() =>
                                          removeIngredienteReceita(ft.id)
                                        }
                                      >
                                        x
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. ESTOQUE */}
      {aba === "estoque" && (
        <div className="anime-fade row-split">
          <div className="col-left">
            <div className="pro-form">
              <div style={{ display: "flex", gap: 10, marginBottom: 15 }}>
                <button
                  className={`btn-action ${
                    tipoAjuste === "ENTRADA" ? "green" : "outline"
                  }`}
                  style={{ flex: 1 }}
                  onClick={() => setTipoAjuste("ENTRADA")}
                >
                  📥 Compra
                </button>
                <button
                  className={`btn-action ${
                    tipoAjuste === "PERDA" ? "red" : "outline"
                  }`}
                  style={{ flex: 1 }}
                  onClick={() => setTipoAjuste("PERDA")}
                >
                  🗑️ Perda
                </button>
              </div>
              <div className="form-group">
                <label>Ingrediente</label>
                <select
                  className="select-pro"
                  value={movimentacao.id}
                  onChange={(e) =>
                    setMovimentacao({ ...movimentacao, id: e.target.value })
                  }
                >
                  <option value="">Selecione...</option>
                  {estoque.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>
                  Qtd {tipoAjuste === "PERDA" ? "Perdida" : "Comprada"}
                </label>
                <input
                  className="input-pro"
                  type="number"
                  value={movimentacao.qtd}
                  onChange={(e) =>
                    setMovimentacao({ ...movimentacao, qtd: e.target.value })
                  }
                />
              </div>
              {tipoAjuste === "ENTRADA" && (
                <div className="form-group">
                  <label>Custo Total (R$)</label>
                  <input
                    className="input-pro"
                    type="number"
                    value={movimentacao.custo}
                    onChange={(e) =>
                      setMovimentacao({
                        ...movimentacao,
                        custo: e.target.value,
                      })
                    }
                  />
                </div>
              )}
              <button
                className={`btn-action ${
                  tipoAjuste === "ENTRADA" ? "green" : "red"
                }`}
                style={{ width: "100%" }}
                onClick={realizarAjusteEstoque}
              >
                Confirmar
              </button>
            </div>
            <div className="pro-form" style={{ marginTop: 20 }}>
              <h4 style={{ marginTop: 0 }}>Novo Ingrediente</h4>
              <div style={{ display: "flex", gap: 5 }}>
                <input
                  className="input-pro"
                  placeholder="Nome"
                  value={novoIngrediente.nome}
                  onChange={(e) =>
                    setNovoIngrediente({
                      ...novoIngrediente,
                      nome: e.target.value,
                    })
                  }
                />
                <input
                  className="input-pro"
                  placeholder="Un"
                  value={novoIngrediente.unidade}
                  onChange={(e) =>
                    setNovoIngrediente({
                      ...novoIngrediente,
                      unidade: e.target.value,
                    })
                  }
                  style={{ width: 80 }}
                />
              </div>
              <button
                className="btn-action outline"
                style={{ width: "100%", marginTop: 10 }}
                onClick={criarIngrediente}
              >
                Cadastrar
              </button>
            </div>
          </div>
          <div className="col-right">
            <div className="table-pro-wrapper">
              <table className="table-pro">
                <thead>
                  <tr>
                    <th>Ingrediente</th>
                    <th>Estoque</th>
                    <th>Custo Médio</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {estoque.map((i) => (
                    <React.Fragment key={i.id}>
                      <tr>
                        <td>{i.nome}</td>
                        <td>
                          <span
                            className={`badge ${
                              i.quantidade < 5 ? "out" : "ok"
                            }`}
                          >
                            {i.quantidade.toFixed(3)} {i.unidade}
                          </span>
                        </td>
                        <td>R$ {(i.custoUnitario || 0).toFixed(2)}</td>
                        <td>
                          <button
                            className="btn-action outline"
                            style={{ padding: "2px 8px" }}
                            onClick={() =>
                              setEditandoIngrediente(
                                editandoIngrediente?.id === i.id ? null : i
                              )
                            }
                          >
                            ✏️
                          </button>
                        </td>
                      </tr>
                      {editandoIngrediente?.id === i.id && (
                        <tr style={{ background: "#eee" }}>
                          <td colSpan="4">
                            <div
                              style={{ display: "flex", gap: 10, padding: 10 }}
                            >
                              <input
                                className="input-pro"
                                value={editandoIngrediente.nome}
                                onChange={(e) =>
                                  setEditandoIngrediente({
                                    ...editandoIngrediente,
                                    nome: e.target.value,
                                  })
                                }
                              />
                              <input
                                className="input-pro"
                                value={editandoIngrediente.unidade}
                                onChange={(e) =>
                                  setEditandoIngrediente({
                                    ...editandoIngrediente,
                                    unidade: e.target.value,
                                  })
                                }
                                style={{ width: 60 }}
                              />
                              <button
                                className="btn-action green"
                                onClick={salvarEdicaoIngrediente}
                              >
                                Salvar
                              </button>
                              <button
                                className="btn-action red"
                                onClick={() => deletarIngrediente(i.id)}
                              >
                                Excluir
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. FINANCEIRO */}
      {aba === "financeiro" && (
        <div className="anime-fade">
          <div
            className="pro-form"
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 10 }}>
              <input
                type="date"
                className="input-pro"
                value={filtroData.inicio}
                onChange={(e) =>
                  setFiltroData({ ...filtroData, inicio: e.target.value })
                }
              />
              <input
                type="date"
                className="input-pro"
                value={filtroData.fim}
                onChange={(e) =>
                  setFiltroData({ ...filtroData, fim: e.target.value })
                }
              />
              <button
                className="btn-action outline"
                onClick={() => {
                  setFiltroData({ inicio: "", fim: "" });
                }}
              >
                Filtrar
              </button>
            </div>
            <button className="btn-action green" onClick={baixarExcel}>
              📥 Baixar Planilha (Excel)
            </button>
          </div>
          <div className="table-pro-wrapper">
            <div style={{ maxHeight: 400, overflowY: "auto" }}>
              <table className="table-pro">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Tipo</th>
                    <th>Descrição</th>
                    <th>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {extrato.map((t) => (
                    <tr key={t.id}>
                      <td>{new Date(t.dataHora).toLocaleDateString()}</td>
                      <td>
                        <span
                          className={`badge ${
                            t.tipo === "ENTRADA" ? "in" : "out"
                          }`}
                        >
                          {t.tipo}
                        </span>
                      </td>
                      <td>{t.descricao}</td>
                      <td style={{ fontWeight: "bold" }}>
                        R$ {t.valor.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. CLIENTES */}
      {aba === "clientes" && (
        <div className="anime-fade">
          <div className="table-pro-wrapper">
            <table className="table-pro">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Endereço</th>
                  <th>Última Compra</th>
                  <th>Total Pedidos</th>
                </tr>
              </thead>
              <tbody>
                {listaClientes.map((c, i) => (
                  <tr key={i}>
                    <td>
                      <b>{c.clienteNome}</b>
                    </td>
                    <td>{c.telefone}</td>
                    <td>{c.endereco}</td>
                    <td>
                      {c.ultimaCompra
                        ? new Date(c.ultimaCompra).toLocaleDateString()
                        : "-"}
                    </td>
                    <td>
                      <span className="badge in">{c.qtdPedidos}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. CONFIGURAÇÕES */}
      {aba === "config" && (
        <div className="anime-fade" style={{ maxWidth: 600, margin: "0 auto" }}>
          <div className="pro-form">
            <h3 style={{ marginTop: 0 }}>⚙️ Configurações da Loja</h3>
            <div className="form-group">
              <label>Nome da Loja (Cabeçalho Cupom)</label>
              <input
                className="input-pro"
                value={configLoja.nomeLoja}
                onChange={(e) =>
                  setConfigLoja({ ...configLoja, nomeLoja: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Telefone</label>
              <input
                className="input-pro"
                value={configLoja.telefoneLoja}
                onChange={(e) =>
                  setConfigLoja({ ...configLoja, telefoneLoja: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Taxa de Entrega Padrão (R$)</label>
              <input
                className="input-pro"
                type="number"
                value={configLoja.taxaPadrao}
                onChange={(e) =>
                  setConfigLoja({ ...configLoja, taxaPadrao: e.target.value })
                }
              />
            </div>
            <button
              className="btn-action green"
              style={{ width: "100%", marginBottom: 20 }}
              onClick={salvarConfig}
            >
              💾 Salvar Configurações
            </button>
            <hr style={{ borderColor: "#eee" }} />
            <h4 style={{ marginBottom: 10 }}>Segurança de Dados</h4>
            <button
              className="btn-action outline"
              style={{
                width: "100%",
                borderColor: "#007bff",
                color: "#007bff",
              }}
              onClick={baixarBackup}
            >
              📥 Fazer Backup do Banco de Dados (Download)
            </button>
            <p style={{ fontSize: "0.8rem", color: "#888", marginTop: 5 }}>
              Recomendado fazer backup ao final de cada dia.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
