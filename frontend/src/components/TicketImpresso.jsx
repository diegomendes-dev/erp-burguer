import React from 'react'

export default function TicketImpresso({ pedido }) {
  if (!pedido) return null

  return (
    <div id="area-impressao">
      <div className="ticket-content">
        <div className="ticket-print-header">
          <h3>BUGGUER HOUSE</h3>
          <p>PEDIDO #{pedido.id}</p>
          <p>{new Date().toLocaleString()}</p>
        </div>
        <div className="ticket-print-body">
          <p><strong>Cliente:</strong> {pedido.clienteNome}</p>
          {pedido.tipoEntrega === 'DELIVERY' && (
            <>
              <p><strong>Endereço:</strong> {pedido.endereco}</p>
              <p><strong>Tel:</strong> {pedido.telefone}</p>
            </>
          )}
          <p>----------------</p>
          {pedido.itens && pedido.itens.map(item => (
            <div key={item.id} className="ticket-print-item">
              <span>{item.quantidade}x {item.produto.nome}</span>
              <span>R$ {(item.produto.preco * item.quantidade).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="ticket-print-total">
          <p>TOTAL: R$ {pedido.total ? pedido.total.toFixed(2) : '0.00'}</p>
        </div>
      </div>
    </div>
  )
}