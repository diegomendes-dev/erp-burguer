const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando o Seed Completo...')

  // 1. LIMPEZA TOTAL (Apaga dados antigos para não duplicar)
  console.log('🧹 Limpando banco...')
  await prisma.adicional.deleteMany()
  await prisma.itemPedido.deleteMany() // Apaga itens de pedido antes dos pedidos
  await prisma.pedido.deleteMany()
  await prisma.fichaTecnica.deleteMany()
  await prisma.produto.deleteMany()
  await prisma.ingrediente.deleteMany()

  // 2. CRIAR INGREDIENTES
  console.log('🥩 Criando Ingredientes...')
  const carne = await prisma.ingrediente.create({
    data: { nome: 'Carne Moída', unidade: 'kg', estoqueAtual: 10.0, custoUnitario: 35.00 }
  })

  const pao = await prisma.ingrediente.create({
    data: { nome: 'Pão de Hambúrguer', unidade: 'un', estoqueAtual: 50.0, custoUnitario: 0.80 }
  })

  const queijo = await prisma.ingrediente.create({
    data: { nome: 'Queijo Cheddar', unidade: 'kg', estoqueAtual: 5.0, custoUnitario: 45.00 }
  })

  const bacon = await prisma.ingrediente.create({
    data: { nome: 'Bacon Fatiado', unidade: 'kg', estoqueAtual: 3.0, custoUnitario: 55.00 }
  })

  // 3. CRIAR PRODUTOS
  console.log('🍔 Criando Produtos...')
  const xburger = await prisma.produto.create({
    data: { nome: 'X-Burger', preco: 18.00, categoria: 'Lanche' }
  })

  const coca = await prisma.produto.create({
    data: { nome: 'Coca-Cola Lata', preco: 6.00, categoria: 'Bebida' }
  })

  // 4. CRIAR FICHA TÉCNICA (Receita do X-Burger)
  console.log('📝 Criando Receitas...')
  await prisma.fichaTecnica.create({
    data: { produtoId: xburger.id, ingredienteId: carne.id, quantidade: 0.150 } // 150g carne
  })
  await prisma.fichaTecnica.create({
    data: { produtoId: xburger.id, ingredienteId: pao.id, quantidade: 1 } // 1 pão
  })
  await prisma.fichaTecnica.create({
    data: { produtoId: xburger.id, ingredienteId: queijo.id, quantidade: 0.030 } // 30g queijo
  })

  // 5. CRIAR ADICIONAIS (O QUE FALTAVA)
  console.log('🥓 Criando Adicionais...')
  
  await prisma.adicional.create({
    data: {
      nome: 'Bacon Extra (+R$3)',
      preco: 3.00,
      quantidade: 0.040, // Gasta 40g de bacon
      ingredienteId: bacon.id
    }
  })

  await prisma.adicional.create({
    data: {
      nome: 'Queijo Extra (+R$2)',
      preco: 2.00,
      quantidade: 0.030, // Gasta 30g de queijo
      ingredienteId: queijo.id
    }
  })

  await prisma.adicional.create({
    data: {
      nome: 'Carne Extra (+R$5)',
      preco: 5.00,
      quantidade: 0.150, // Gasta 150g de carne
      ingredienteId: carne.id
    }
  })

  console.log('✅ Tudo pronto! Banco recriado com sucesso.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })