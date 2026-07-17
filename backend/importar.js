const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('banco.db');

const dados = {
  "cardapio": [
    {
      "categoria": "Hambúrgueres",
      "itens": [
        { "nome": "Burgguer house 1", "preco": 17.00 },
        { "nome": "Burgguer house 2", "preco": 19.00 },
        { "nome": "Burgguer house 3", "preco": 18.00 },
        { "nome": "Burgguer house 4", "preco": 17.00 },
        { "nome": "X-Bacon", "preco": 16.00 },
        { "nome": "X-Salada", "preco": 17.00 },
        { "nome": "X-tudo", "preco": 20.00 },
        { "nome": "Doritos", "preco": 20.00 }
      ]
    },
    {
      "categoria": "Porções",
      "itens": [
        { "nome": "Batata P, bacon e cheddar", "preco": 12.00 },
        { "nome": "Batata G, bacon e cheddar", "preco": 22.00 },
        { "nome": "Cebola empanada 3uni", "preco": 4.00 },
        { "nome": "Mini coxinhas 15 uni", "preco": 12.00 },
        { "nome": "Mini bolinha de queijo 15 uni", "preco": 13.00 },
        { "nome": "Coxinha", "preco": 3.00 }
      ]
    },
    {
      "categoria": "Doces",
      "itens": [
        { "nome": "Pudim", "preco": 7.00 }
      ]
    },
    {
      "categoria": "Adicionais",
      "itens": [
        { "nome": "Carne", "preco": 6.00 },
        { "nome": "Ovo", "preco": 2.00 },
        { "nome": "Mussarela empanada", "preco": 6.00 }
      ]
    },
    {
      "categoria": "Bebidas",
      "itens": [
        { "nome": "Coca cola 350ml", "preco": 6.00 },
        { "nome": "Guaraná 350ml", "preco": 6.00 },
        { "nome": "Fanta uva 350ml", "preco": 6.00 },
        { "nome": "Fanta laranja 350ml", "preco": 6.00 },
        { "nome": "Sprit 350ml", "preco": 6.00 },
        { "nome": "Pepsi 1L", "preco": 9.00 },
        { "nome": "Coca cola 1L", "preco": 9.00 },
        { "nome": "Sukita laranja 1L", "preco": 8.00 },
        { "nome": "Guaraná 1L", "preco": 8.00 },
        { "nome": "Coca cola 2L", "preco": 15.00 },
        { "nome": "Fanta laranja 2L", "preco": 13.00 },
        { "nome": "Guaraná 2L", "preco": 14.00 },
        { "nome": "Pepsi 2L", "preco": 14.00 }
      ]
    },
    {
      "categoria": "Sucos",
      "itens": [
        { "nome": "Suco Abacaxi", "preco": 7.00 },
        { "nome": "Suco Maracujá", "preco": 7.00 },
        { "nome": "Suco Graviola", "preco": 7.00 },
        { "nome": "Suco Manga", "preco": 7.00 },
        { "nome": "Vitamina Manga", "preco": 9.00 },
        { "nome": "Suco Goiaba", "preco": 7.00 },
        { "nome": "Vitamina Goiaba", "preco": 9.00 }
      ]
    }
  ]
};

db.serialize(() => {
    console.log("🧹 Limpando cardápio antigo...");
    db.run("DELETE FROM produtos");
    db.run("DELETE FROM adicionais");
    db.run("DELETE FROM sqlite_sequence WHERE name='produtos'"); // Reseta o ID pra 1
    db.run("DELETE FROM sqlite_sequence WHERE name='adicionais'");

    console.log("🚀 Cadastrando novos itens...");
    
    const stmtProd = db.prepare("INSERT INTO produtos (nome, preco, categoria, disponivel) VALUES (?, ?, ?, 1)");
    const stmtAdd = db.prepare("INSERT INTO adicionais (nome, preco) VALUES (?, ?)");

    dados.cardapio.forEach(grupo => {
        if (grupo.categoria === "Adicionais") {
            // Cadastra na tabela de adicionais
            grupo.itens.forEach(item => {
                stmtAdd.run(item.nome, item.preco);
                console.log(`➕ Adicional: ${item.nome}`);
            });
        } else {
            // Cadastra na tabela de produtos
            grupo.itens.forEach(item => {
                stmtProd.run(item.nome, item.preco, grupo.categoria);
                console.log(`🍔 Produto: ${item.nome} (${grupo.categoria})`);
            });
        }
    });

    stmtProd.finalize();
    stmtAdd.finalize();
    
    console.log("✅ TERMINADO! Cardápio do BURGGUER HOUSE importado com sucesso.");
});