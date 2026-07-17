import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import "./Caixa.css";

export default function Caixa({ produtos, adicionais, onFinalizarPedido }) {
  const [carrinho, setCarrinho] = useState([]);
  const [busca, setBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("Todos");

  // DADOS DO PEDIDO
  const [telefone, setTelefone] = useState("");
  const [cliente, setCliente] = useState("");
  const [tipoEntrega, setTipoEntrega] = useState("BALCAO");
  const [endereco, setEndereco] = useState("");

  // PAGAMENTO & FINANCEIRO
  const [pagamento, setPagamento] = useState("Dinheiro");
  const [valorTaxa, setValorTaxa] = useState("");
  const [desconto, setDesconto] = useState("");
  const [trocoPara, setTrocoPara] = useState(""); // Quanto o cliente deu em dinheiro
  const [obsGeral, setObsGeral] = useState(""); // Obs do pedido inteiro

  // CONFIGURAÇÃO
  const [configLoja, setConfigLoja] = useState({ nomeLoja: "BURGER HOUSE" });

  // CONTROLES DE UI
  const [modalAberto, setModalAberto] = useState(false);
  const [itemEmEdicao, setItemEmEdicao] = useState(null);
  const [dadosImpressao, setDadosImpressao] = useState(null);

  // --- CARREGAR CONFIG ---
  useEffect(() => {
    axios
      .get("http://localhost:3000/config")
      .then((res) => {
        if (res.data.nomeLoja) setConfigLoja(res.data);
        // Se tiver taxa padrão, já preenche
        if (res.data.taxaPadrao) setValorTaxa(res.data.taxaPadrao);
      })
      .catch(() => {});
  }, []);

  // --- CÁLCULOS EM TEMPO REAL ---
  const subtotal = carrinho.reduce((acc, item) => acc + item.precoTotalItem, 0);
  const totalFinal =
    subtotal + (parseFloat(valorTaxa) || 0) - (parseFloat(desconto) || 0);
  const valorTroco = (parseFloat(trocoPara) || 0) - totalFinal;

  // --- BUSCA INTELIGENTE DE CLIENTE ---
  const handleBuscaCliente = async () => {
    if (telefone.length >= 8) {
      try {
        const res = await axios.get(
          `http://localhost:3000/clientes/busca/${telefone}`
        );
        if (res.data && res.data.clienteNome) {
          setCliente(res.data.clienteNome);
          if (res.data.endereco) setEndereco(res.data.endereco);
          // Se achou endereço, sugere delivery
          if (res.data.endereco) setTipoEntrega("DELIVERY");
        }
      } catch (e) {}
    }
  };

  // --- MANIPULAÇÃO DO CARRINHO ---
  const abrirModalProduto = (produto) => {
    if (!produto.disponivel) return; // Bloqueia item pausado
    setItemEmEdicao({ ...produto, obs: "", adicionaisSelecionados: [] });
    setModalAberto(true);
  };

  const toggleAdicional = (adicId) => {
    const jaTem = itemEmEdicao.adicionaisSelecionados.includes(adicId);
    const novos = jaTem
      ? itemEmEdicao.adicionaisSelecionados.filter((id) => id !== adicId)
      : [...itemEmEdicao.adicionaisSelecionados, adicId];
    setItemEmEdicao({ ...itemEmEdicao, adicionaisSelecionados: novos });
  };

  const confirmarAdicao = () => {
    let precoAdic = 0;
    let nomesAdic = [];
    itemEmEdicao.adicionaisSelecionados.forEach((id) => {
      const ad = adicionais.find((a) => a.id === id);
      if (ad) {
        precoAdic += ad.preco;
        nomesAdic.push(ad.nome);
      }
    });

    setCarrinho([
      ...carrinho,
      {
        ...itemEmEdicao,
        uuid: Math.random(),
        precoTotalItem: itemEmEdicao.preco + precoAdic,
        adicionaisDescricao: nomesAdic.join(", "),
        adicionaisIds: itemEmEdicao.adicionaisSelecionados,
        observacao: itemEmEdicao.obs,
      },
    ]);
    setModalAberto(false);
  };

  // --- FINALIZAÇÃO ---
  const finalizar = (acao) => {
    if (!cliente) return alert("⚠️ Informe o Nome do Cliente!");
    if (carrinho.length === 0) return alert("⚠️ Carrinho vazio!");
    if (tipoEntrega === "DELIVERY" && !endereco)
      return alert("⚠️ Informe o Endereço para entrega!");

    const venda = {
      cliente,
      pagamento,
      tipoEntrega,
      telefone,
      endereco,
      valorTaxa: parseFloat(valorTaxa || 0),
      carrinho,
      desconto: parseFloat(desconto || 0),
      taxaServico: 0,
      total: totalFinal,
      observacaoPedido: obsGeral, // Nova Obs Geral
      trocoPara: pagamento === "Dinheiro" ? trocoPara : null, // Salva info do troco
    };

    onFinalizarPedido(venda, (dados) => {
      if (acao === "IMPRIMIR") {
        setDadosImpressao({ ...venda, id: dados.id, dataHora: new Date() });
        setTimeout(() => {
          window.print();
          limpar();
          setDadosImpressao(null);
        }, 500);
      } else {
        alert("✅ Pedido Salvo com Sucesso!");
        limpar();
      }
    });
  };

  const limpar = () => {
    setCarrinho([]);
    setCliente("");
    setEndereco("");
    setTelefone("");
    setDesconto("");
    setTrocoPara("");
    setObsGeral("");
    // Não limpa a taxa se for padrão
  };

  // --- FILTROS ---
  const categoriasDin = useMemo(() => {
    const todas = produtos
      .map((p) => p.categoria)
      .filter((c) => c && c.trim() !== "");
    return ["Todos", ...[...new Set(todas)].sort()];
  }, [produtos]);

  const produtosFiltrados = produtos.filter((p) => {
    const nomeMatch = p.nome.toLowerCase().includes(busca.toLowerCase());
    const catMatch =
      categoriaAtiva === "Todos" || p.categoria === categoriaAtiva;
    return nomeMatch && catMatch;
  });

  return (
    <div className="caixa-layout">
      {/* --- ÁREA DE IMPRESSÃO (Oculta) --- */}
      <div id="area-impressao">
        {dadosImpressao && (
          <div>
            <div className="cupom-header">
              <h2>{configLoja.nomeLoja}</h2>
              <p>Pedido #{dadosImpressao.id}</p>
              <p>{dadosImpressao.dataHora.toLocaleString()}</p>
            </div>
            <div className="cupom-info">
              <p>{dadosImpressao.cliente}</p>
              <p style={{ fontSize: "12px" }}>{dadosImpressao.telefone}</p>
              <p style={{ fontSize: "12px", fontWeight: "bold" }}>
                {dadosImpressao.tipoEntrega}
                {dadosImpressao.tipoEntrega === "DELIVERY" &&
                  ` - ${dadosImpressao.endereco}`}
              </p>
              {dadosImpressao.observacaoPedido && (
                <p style={{ marginTop: 5 }}>
                  OBS: {dadosImpressao.observacaoPedido}
                </p>
              )}
            </div>
            <table className="cupom-table">
              <tbody>
                {dadosImpressao.carrinho.map((item, i) => (
                  <tr key={i}>
                    <td className="cupom-qtd">{item.quantidade || 1}x</td>
                    <td>
                      <div className="cupom-item">{item.nome}</div>
                      {item.adicionaisDescricao && (
                        <span className="cupom-sub">
                          + {item.adicionaisDescricao}
                        </span>
                      )}
                      {item.observacao && (
                        <span className="cupom-obs">
                          ITEM OBS: {item.observacao}
                        </span>
                      )}
                    </td>
                    <td className="cupom-preco">
                      {item.precoTotalItem.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="cupom-totais">
              {dadosImpressao.valorTaxa > 0 && (
                <p>Entrega: R$ {dadosImpressao.valorTaxa.toFixed(2)}</p>
              )}
              {dadosImpressao.desconto > 0 && (
                <p>Desconto: - R$ {dadosImpressao.desconto.toFixed(2)}</p>
              )}
              <div className="cupom-total-final">
                TOTAL: R$ {dadosImpressao.total.toFixed(2)}
              </div>
              <p style={{ marginTop: 5 }}>
                Pagamento: {dadosImpressao.pagamento}
              </p>
              {dadosImpressao.trocoPara && (
                <p>
                  Troco p/: R$ {parseFloat(dadosImpressao.trocoPara).toFixed(2)}
                </p>
              )}
            </div>
            <div className="cupom-footer">
              <p>Obrigado pela preferência!</p>
            </div>
          </div>
        )}
      </div>

      {/* --- LADO ESQUERDO: PRODUTOS --- */}
      <div className="caixa-catalogo">
        <div className="filtros-container">
          <input
            className="busca-input"
            placeholder="🔍 Buscar produto (F2)..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            autoFocus
          />
        </div>

        <div className="categorias-list">
          {categoriasDin.map((c) => (
            <button
              key={c}
              className="tag-categoria"
              onClick={() => setCategoriaAtiva(c)}
              style={{
                background: categoriaAtiva === c ? "#ea1d2c" : "white",
                color: categoriaAtiva === c ? "white" : "#555",
                borderColor: categoriaAtiva === c ? "#ea1d2c" : "#ddd",
              }}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid-produtos">
          {produtosFiltrados.map((p) => (
            <div
              key={p.id}
              className={`card-produto ${!p.disponivel ? "indisponivel" : ""}`}
              onClick={() => abrirModalProduto(p)}
            >
              <div>
                <h4>{p.nome}</h4>
                <span style={{ fontSize: "0.8rem", color: "#777" }}>
                  {p.categoria}
                </span>
              </div>
              <span className="preco">R$ {p.preco.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* --- LADO DIREITO: CARRINHO --- */}
      <div className="caixa-carrinho">
        <div className="carrinho-header">
          <h3>🛒 Carrinho ({carrinho.length})</h3>
          <span>R$ {subtotal.toFixed(2)}</span>
        </div>

        <div className="lista-itens">
          {carrinho.length === 0 && (
            <div style={{ textAlign: "center", color: "#999", marginTop: 20 }}>
              Adicione itens ao pedido
            </div>
          )}
          {carrinho.map((item) => (
            <div key={item.uuid} className="item-pedido">
              <div className="item-info">
                <strong>{item.nome}</strong>
                {item.adicionaisDescricao && (
                  <small style={{ color: "green" }}>
                    + {item.adicionaisDescricao}
                    <br />
                  </small>
                )}
                {item.observacao && (
                  <small style={{ color: "orange" }}>
                    Obs: {item.observacao}
                  </small>
                )}
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: "bold" }}>
                  R$ {item.precoTotalItem.toFixed(2)}
                </div>
                <button
                  className="btn-remove"
                  onClick={() =>
                    setCarrinho(carrinho.filter((i) => i.uuid !== item.uuid))
                  }
                >
                  remover
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="checkout-area">
          <div className="form-checkout">
            <input
              className="input-check"
              placeholder="Telefone (Busca Auto)"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              onBlur={handleBuscaCliente}
            />
            <input
              className="input-check"
              placeholder="Nome Cliente"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
            />
          </div>

          <div className="form-checkout">
            <select
              className="select-check"
              value={tipoEntrega}
              onChange={(e) => setTipoEntrega(e.target.value)}
            >
              <option value="BALCAO">Balcão</option>
              <option value="DELIVERY">Delivery</option>
              <option value="MESA">Mesa</option>
            </select>
            <select
              className="select-check"
              value={pagamento}
              onChange={(e) => setPagamento(e.target.value)}
            >
              <option>Dinheiro</option>
              <option>Pix</option>
              <option>Cartão</option>
            </select>
          </div>

          {tipoEntrega === "DELIVERY" && (
            <div className="form-checkout">
              <input
                className="input-check"
                placeholder="Endereço Completo"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                style={{ gridColumn: "span 2" }}
              />
            </div>
          )}

          {/* ÁREA DE TROCO (SÓ APARECE SE FOR DINHEIRO) */}
          {pagamento === "Dinheiro" && (
            <div className="box-troco">
              <span>💵 Troco para:</span>
              <input
                type="number"
                placeholder="R$ Valor Entregue"
                value={trocoPara}
                onChange={(e) => setTrocoPara(e.target.value)}
                style={{
                  padding: 5,
                  width: 100,
                  border: "1px solid #ccc",
                  borderRadius: 4,
                }}
              />
              <span className="troco-display">
                Devolver: R$ {valorTroco > 0 ? valorTroco.toFixed(2) : "0.00"}
              </span>
            </div>
          )}

          <input
            className="input-check"
            placeholder="Observação Geral do Pedido (Ex: Tocar campainha)"
            value={obsGeral}
            onChange={(e) => setObsGeral(e.target.value)}
            style={{ marginBottom: 10, width: "100%" }}
          />

          <div className="resumo-valores">
            <div className="linha-valor">
              <span>Taxa Entrega</span>
              <input
                type="number"
                value={valorTaxa}
                onChange={(e) => setValorTaxa(e.target.value)}
                style={{
                  width: 60,
                  textAlign: "right",
                  border: "none",
                  background: "transparent",
                  borderBottom: "1px solid #ccc",
                }}
                placeholder="0.00"
              />
            </div>
            <div className="linha-valor">
              <span>Desconto</span>
              <input
                type="number"
                value={desconto}
                onChange={(e) => setDesconto(e.target.value)}
                style={{
                  width: 60,
                  textAlign: "right",
                  border: "none",
                  background: "transparent",
                  borderBottom: "1px solid #ccc",
                }}
                placeholder="0.00"
              />
            </div>
            <div className="linha-total">
              <span>TOTAL A PAGAR</span>
              <span style={{ color: "#ea1d2c" }}>
                R$ {totalFinal.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="btn-group">
            <button className="btn-print" onClick={() => finalizar("IMPRIMIR")}>
              🖨️ Imprimir
            </button>
            <button className="btn-finish" onClick={() => finalizar("SALVAR")}>
              ✅ Finalizar (F9)
            </button>
          </div>
        </div>
      </div>

      {/* --- MODAL DE PRODUTO --- */}
      {modalAberto && itemEmEdicao && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginTop: 0 }}>{itemEmEdicao.nome}</h3>
            <p style={{ color: "#666", marginBottom: 15 }}>
              Preço Base: R$ {itemEmEdicao.preco.toFixed(2)}
            </p>

            <label style={{ fontWeight: "bold" }}>Observações do Item:</label>
            <input
              className="input-check"
              placeholder="Ex: Sem cebola, ponto da carne..."
              value={itemEmEdicao.obs}
              onChange={(e) =>
                setItemEmEdicao({ ...itemEmEdicao, obs: e.target.value })
              }
              style={{ marginTop: 5 }}
            />

            {adicionais.length > 0 && (
              <div style={{ marginTop: 15 }}>
                <label style={{ fontWeight: "bold" }}>Adicionais:</label>
                <div className="adic-grid">
                  {adicionais.map((ad) => (
                    <div
                      key={ad.id}
                      className={`adic-item ${
                        itemEmEdicao.adicionaisSelecionados.includes(ad.id)
                          ? "selected"
                          : ""
                      }`}
                      onClick={() => toggleAdicional(ad.id)}
                    >
                      {ad.nome} (+R${ad.preco})
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button
                className="btn-print"
                onClick={() => setModalAberto(false)}
              >
                Cancelar
              </button>
              <button className="btn-finish" onClick={confirmarAdicao}>
                Adicionar ao Pedido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
