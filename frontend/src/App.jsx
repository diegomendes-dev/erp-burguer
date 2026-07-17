import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";
import Caixa from "./pages/Caixa";
import Gestao from "./pages/Gestao";
import Cozinha from "./pages/Cozinha";

function App() {
  const [pagina, setPagina] = useState("home");

  // Dados Globais
  const [produtos, setProdutos] = useState([]);
  const [adicionais, setAdicionais] = useState([]);
  const [estoque, setEstoque] = useState([]);

  // Dashboard Live Data
  const [resumoDia, setResumoDia] = useState({ Total: 0, Qtd: 0, Saidas: 0 });
  const [pedidosFila, setPedidosFila] = useState(0);
  const [alertaEstoque, setAlertaEstoque] = useState(0);

  useEffect(() => {
    carregarDadosGlobais();
    const interval = setInterval(carregarDashboard, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (pagina === "home") carregarDashboard();
  }, [pagina]);

  const carregarDadosGlobais = async () => {
    try {
      const [p, a, e] = await Promise.all([
        axios.get("http://localhost:3000/produtos"),
        axios.get("http://localhost:3000/adicionais"),
        axios.get("http://localhost:3000/estoque"),
      ]);
      setProdutos(p.data);
      setAdicionais(a.data);
      setEstoque(e.data);
    } catch (e) {
      console.error("Erro dados", e);
    }
  };

  const carregarDashboard = async () => {
    try {
      const [fin, ped, est] = await Promise.all([
        axios.get("http://localhost:3000/financeiro/fechamento-dia"),
        axios.get("http://localhost:3000/pedidos/pendentes"),
        axios.get("http://localhost:3000/estoque"),
      ]);
      setResumoDia(fin.data || { Total: 0, Qtd: 0 });
      setPedidosFila(ped.data.filter((p) => p.status === "PENDENTE").length);
      setAlertaEstoque(est.data.filter((i) => i.quantidade < 5).length);
    } catch (e) {}
  };

  // --- ACTIONS ---
  const handleFinalizarPedido = async (dadosVenda, callback) => {
    try {
      const res = await axios.post("http://localhost:3000/pedidos", dadosVenda);
      carregarDashboard();
      callback(res.data);
    } catch (e) {
      alert("Erro ao salvar pedido");
    }
  };

  const actionsGestao = {
    lancarDespesa: async (d) => {
      await axios.post("http://localhost:3000/financeiro/despesa", d);
      carregarDashboard();
    },
    entradaEstoque: async (id, qtd, custo) => {
      await axios.post("http://localhost:3000/estoque/entrada", {
        ingredienteId: id,
        quantidade: qtd,
        custo,
      });
      carregarDashboard();
    },
    criarProduto: async (p) => {
      await axios.post("http://localhost:3000/produtos", p);
      carregarDadosGlobais();
    },
    deletarProduto: async (id) => {
      await axios.delete(`http://localhost:3000/produtos/${id}`);
      carregarDadosGlobais();
    },
    fecharCaixa: async () => {
      const valor = prompt("Valor em dinheiro na gaveta:");
      if (valor) {
        const res = await axios.post("http://localhost:3000/caixa/fechar", {
          saldoInformado: valor,
        });
        alert(`Quebra: R$ ${res.data.quebraDeCaixa.toFixed(2)}`);
        carregarDashboard();
      }
    },
  };

  // --- SEGURANÇA ---
  const acessarGestao = () => {
    const senha = prompt("🔒 Digite a Senha de Administrador:");
    // SENHA PADRÃO: 1234 (Você pode mudar aqui ou criar rota no banco depois)
    if (senha === "1234") {
      setPagina("gestao");
    } else {
      alert("Acesso Negado!");
    }
  };

  return (
    <div className="app-container">
      {/* HEADER FIXO */}
      <header className="main-header">
        <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
          {pagina !== "home" && (
            <button className="btn-voltar" onClick={() => setPagina("home")}>
              ⬅ Voltar
            </button>
          )}
          <h1>🍔 Burgguer House</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
          <span className="status-badge">● Online</span>
          <div style={{ fontWeight: "bold", color: "#ea1d2c" }}>
            {new Date().toLocaleTimeString().substring(0, 5)}
          </div>
        </div>
      </header>

      {/* CONTEÚDO */}
      <main style={{ flex: 1 }}>
        {pagina === "home" && (
          <div className="dashboard-home">
            <div className="cards-resumo-container">
              <div className="card-kpi">
                <small>Faturamento Hoje</small>
                <div className="valor">R$ {resumoDia.Total?.toFixed(2)}</div>
              </div>
              <div className="card-kpi">
                <small>Pedidos Realizados</small>
                <div className="valor">{resumoDia.Qtd}</div>
              </div>
              <div
                className="card-kpi"
                style={{ borderColor: pedidosFila > 0 ? "#fcbb00" : "#dcdcdc" }}
              >
                <small>Fila da Cozinha</small>
                <div
                  className="valor"
                  style={{ color: pedidosFila > 0 ? "#fcbb00" : "#3e3e3e" }}
                >
                  {pedidosFila}
                </div>
              </div>
              <div
                className="card-kpi"
                style={{
                  borderColor: alertaEstoque > 0 ? "#ea1d2c" : "#dcdcdc",
                }}
              >
                <small>Estoque Baixo</small>
                <div
                  className="valor"
                  style={{ color: alertaEstoque > 0 ? "#ea1d2c" : "#3e3e3e" }}
                >
                  {alertaEstoque}
                </div>
              </div>
            </div>

            <h3 style={{ color: "#3e3e3e", marginBottom: 20 }}>
              Acesso Rápido
            </h3>
            <div className="nav-grid">
              <button className="nav-card" onClick={() => setPagina("caixa")}>
                <span>🛒</span> Novo Pedido
              </button>
              <button className="nav-card" onClick={() => setPagina("cozinha")}>
                <span>👨‍🍳</span> Tela Cozinha
              </button>
              {/* BOTÃO GESTÃO PROTEGIDO */}
              <button
                className="nav-card"
                onClick={acessarGestao}
                style={{ borderColor: "#ea1d2c", color: "#ea1d2c" }}
              >
                <span>⚙️</span> Gestão (Admin)
              </button>
            </div>
          </div>
        )}

        {pagina === "caixa" && (
          <Caixa
            produtos={produtos}
            adicionais={adicionais}
            onFinalizarPedido={handleFinalizarPedido}
          />
        )}

        {pagina === "gestao" && (
          <Gestao
            balanco={resumoDia}
            estoque={estoque}
            produtos={produtos}
            actions={actionsGestao}
          />
        )}

        {pagina === "cozinha" && <Cozinha />}
      </main>
    </div>
  );
}

export default App;
