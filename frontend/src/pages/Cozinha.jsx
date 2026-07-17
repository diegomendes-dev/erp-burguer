import React, { useState, useEffect } from "react";
import axios from "axios";
import "./Cozinha.css";

// URL de um som de "Ding" curto (opcional, pode baixar um mp3 e por na pasta public)
const AUDIO_URL = "https://actions.google.com/sounds/v1/alarms/beep_short.ogg";

export default function Cozinha() {
  const [pedidos, setPedidos] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [aba, setAba] = useState("pendentes"); // 'pendentes' | 'historico'
  const [itensMarcados, setItensMarcados] = useState({}); // { pedidoId_itemIndex: true }
  const [agora, setAgora] = useState(new Date());

  useEffect(() => {
    carregar();
    // Atualiza pedidos a cada 5s
    const intervalDados = setInterval(carregar, 5000);
    // Atualiza o relógio (timer) a cada 10s para mudar as cores
    const intervalRelogio = setInterval(() => setAgora(new Date()), 10000);

    return () => {
      clearInterval(intervalDados);
      clearInterval(intervalRelogio);
    };
  }, []);

  const carregar = async () => {
    try {
      // 1. Busca Pendentes
      const resPendentes = await axios.get(
        "http://localhost:3000/pedidos/pendentes"
      );
      const novosPedidos = resPendentes.data.filter(
        (p) => p.status === "PENDENTE"
      );

      // Lógica de Som: Se tiver mais pedidos agora do que antes, toca som
      setPedidos((prev) => {
        if (novosPedidos.length > prev.length && prev.length !== 0) {
          tocarSom();
        }
        return novosPedidos;
      });

      // 2. Busca Histórico (se estiver na aba histórico)
      if (aba === "historico") {
        const resHist = await axios.get(
          "http://localhost:3000/pedidos/concluidos-hoje"
        );
        setHistorico(resHist.data);
      }
    } catch (error) {}
  };

  const tocarSom = () => {
    const audio = new Audio(AUDIO_URL);
    audio.play().catch((e) => console.log("Navegador bloqueou som automático"));
  };

  const concluir = async (id) => {
    await axios.patch(`http://localhost:3000/pedidos/${id}/concluir`);
    carregar(); // Recarrega imediato
  };

  const desfazer = async (id) => {
    if (!window.confirm("Voltar pedido para a fila de produção?")) return;
    await axios.patch(`http://localhost:3000/pedidos/${id}/undo`);
    // Muda para aba pendentes automaticamente
    setAba("pendentes");
    carregar();
  };

  const toggleItemCheck = (pedidoId, index) => {
    const key = `${pedidoId}_${index}`;
    setItensMarcados((prev) => ({
      ...prev,
      [key]: !prev[key], // Inverte o estado (riscado/não riscado)
    }));
  };

  // Função para calcular tempo decorrido
  const getTempoDecorrido = (dataHora) => {
    const pedidoTime = new Date(dataHora).getTime();
    const diffMs = agora.getTime() - pedidoTime;
    const diffMins = Math.floor(diffMs / 60000);
    return diffMins;
  };

  // Define a classe de urgência
  const getClasseUrgencia = (minutos) => {
    if (minutos >= 20) return "atrasado"; // Vermelho
    if (minutos >= 10) return "atencao"; // Amarelo
    return "normal"; // Verde
  };

  // Escolhe qual lista mostrar
  const listaExibicao = aba === "pendentes" ? pedidos : historico;

  return (
    <div className="kds-container">
      {/* CABEÇALHO */}
      <div className="kds-header">
        <div>
          <h2 style={{ margin: 0, color: "white" }}>🖥️ KDS Cozinha</h2>
          <small style={{ color: "#ccc" }}>Kitchen Display System</small>
        </div>

        <div className="kds-tabs">
          <button
            className={aba === "pendentes" ? "active" : ""}
            onClick={() => setAba("pendentes")}
          >
            🔥 Fila ({pedidos.length})
          </button>
          <button
            className={aba === "historico" ? "active" : ""}
            onClick={() => {
              setAba("historico");
              carregar();
            }}
          >
            ✅ Finalizados
          </button>
        </div>
      </div>

      {/* ÁREA DE PEDIDOS */}
      {listaExibicao.length === 0 ? (
        <div className="empty-state">
          <h1>
            {aba === "pendentes" ? "Tudo Limpo! 👨‍🍳" : "Nenhum histórico hoje"}
          </h1>
          <p>{aba === "pendentes" ? "Aguardando novos pedidos..." : ""}</p>
        </div>
      ) : (
        <div className="kds-grid">
          {listaExibicao.map((p) => {
            const minutos = getTempoDecorrido(p.dataHora);
            const statusClass =
              aba === "historico" ? "normal" : getClasseUrgencia(minutos);

            return (
              <div key={p.id} className={`ticket ${statusClass}`}>
                <div className="ticket-header">
                  <span>#{p.id}</span>
                  {aba === "pendentes" && (
                    <span className="timer-badge">⏱ {minutos} min</span>
                  )}
                  {aba === "historico" && <span>(Concluído)</span>}
                </div>

                <div className="ticket-body">
                  <div className="cliente-info">
                    <span className="cliente-nome">{p.clienteNome}</span>
                    <span className="tipo-entrega">
                      {p.tipoEntrega === "DELIVERY"
                        ? "🛵 Delivery"
                        : `🏪 ${p.tipoEntrega}`}
                    </span>
                  </div>

                  <div className="itens-lista">
                    {p.itens.map((item, i) => {
                      const isChecked = itensMarcados[`${p.id}_${i}`];
                      return (
                        <div
                          key={i}
                          className={`item-row ${isChecked ? "checked" : ""}`}
                          onClick={() => toggleItemCheck(p.id, i)}
                        >
                          <span className="item-qtd">{item.quantidade}</span>
                          <div className="item-desc">
                            {item.nomeProduto}
                            {item.adicionais && (
                              <span className="item-adds">
                                {" "}
                                + {item.adicionais}
                              </span>
                            )}
                            {item.observacao && (
                              <div className="item-obs">
                                ⚠️ {item.observacao}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="ticket-footer">
                  {aba === "pendentes" ? (
                    <button
                      className="btn-kds btn-concluir"
                      onClick={() => concluir(p.id)}
                    >
                      PRONTO ✅
                    </button>
                  ) : (
                    <button
                      className="btn-kds btn-undo"
                      onClick={() => desfazer(p.id)}
                    >
                      ↩ DESFAZER
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
