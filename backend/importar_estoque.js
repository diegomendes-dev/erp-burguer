const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('banco.db');

// 1. LISTA DE INGREDIENTES PARA CADASTRAR (Com estoque inicial fictício)
const ingredientes = [
    { nome: "Pão de Hambúrguer", unidade: "un", qtd: 100 },
    { nome: "Carne (Blend)", unidade: "kg", qtd: 20.00 }, // 20kg
    { nome: "Bacon Fatiado", unidade: "kg", qtd: 5.00 },
    { nome: "Queijo Mussarela", unidade: "kg", qtd: 5.00 },
    { nome: "Queijo Coalho", unidade: "kg", qtd: 5.00 },
    { nome: "Cheddar Cremoso", unidade: "kg", qtd: 10.00 }, // Balde
    { nome: "Molho Barbecue", unidade: "kg", qtd: 2.00 },
    { nome: "Ovo", unidade: "un", qtd: 60 }, // 2 pentes
    { nome: "Alface", unidade: "un", qtd: 10 }, // 10 pés
    { nome: "Tomate", unidade: "kg", qtd: 5.00 },
    { nome: "Cebola Caramelizada", unidade: "kg", qtd: 3.00 },
    { nome: "Batata Congelada", unidade: "kg", qtd: 20.00 },
    { nome: "Massa de Coxinha", unidade: "kg", qtd: 5.00 },
    { nome: "Doritos", unidade: "kg", qtd: 1.00 }
];

// 2. AS RECEITAS (FICHA TÉCNICA)
// Aqui ligamos o Nome do Lanche -> Ingredientes e Quantidades
const receitas = [
    {
        produto: "Burgguer house 1",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 }, // 100g
            { nome: "Bacon Fatiado", qtd: 0.030 }, // 30g
            { nome: "Cheddar Cremoso", qtd: 0.030 },
            { nome: "Alface", qtd: 0.1 }, // 1 folha (estimado)
            { nome: "Tomate", qtd: 0.020 }
        ]
    },
    {
        produto: "Burgguer house 2",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Ovo", qtd: 1 },
            { nome: "Bacon Fatiado", qtd: 0.030 },
            { nome: "Cheddar Cremoso", qtd: 0.030 },
            { nome: "Molho Barbecue", qtd: 0.020 },
            { nome: "Alface", qtd: 0.1 },
            { nome: "Tomate", qtd: 0.020 }
        ]
    },
    {
        produto: "Burgguer house 3",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Queijo Coalho", qtd: 0.050 },
            { nome: "Bacon Fatiado", qtd: 0.030 },
            { nome: "Cebola Caramelizada", qtd: 0.030 },
            { nome: "Cheddar Cremoso", qtd: 0.030 }
        ]
    },
    {
        produto: "Burgguer house 4",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Queijo Coalho", qtd: 0.050 },
            { nome: "Cebola Caramelizada", qtd: 0.030 },
            { nome: "Molho Barbecue", qtd: 0.020 },
            { nome: "Cheddar Cremoso", qtd: 0.030 }
        ]
    },
    {
        produto: "X-Bacon",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Queijo Mussarela", qtd: 0.040 },
            { nome: "Bacon Fatiado", qtd: 0.040 },
            { nome: "Cheddar Cremoso", qtd: 0.030 }
        ]
    },
    {
        produto: "X-Salada",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Queijo Mussarela", qtd: 0.040 },
            { nome: "Bacon Fatiado", qtd: 0.020 },
            { nome: "Alface", qtd: 0.1 },
            { nome: "Tomate", qtd: 0.020 },
            { nome: "Cheddar Cremoso", qtd: 0.030 }
        ]
    },
    {
        produto: "X-tudo",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Ovo", qtd: 1 },
            { nome: "Queijo Mussarela", qtd: 0.040 },
            { nome: "Bacon Fatiado", qtd: 0.030 },
            { nome: "Cebola Caramelizada", qtd: 0.020 },
            { nome: "Alface", qtd: 0.1 },
            { nome: "Tomate", qtd: 0.020 },
            { nome: "Cheddar Cremoso", qtd: 0.030 }
        ]
    },
    {
        produto: "Doritos",
        ingredientes: [
            { nome: "Pão de Hambúrguer", qtd: 1 },
            { nome: "Carne (Blend)", qtd: 0.100 },
            { nome: "Queijo Mussarela", qtd: 0.040 },
            { nome: "Bacon Fatiado", qtd: 0.030 },
            { nome: "Doritos", qtd: 0.050 },
            { nome: "Alface", qtd: 0.1 },
            { nome: "Cheddar Cremoso", qtd: 0.040 }
        ]
    },
    // PORÇÕES
    {
        produto: "Batata P, bacon e cheddar",
        ingredientes: [
            { nome: "Batata Congelada", qtd: 0.200 }, // 200g
            { nome: "Bacon Fatiado", qtd: 0.030 },
            { nome: "Cheddar Cremoso", qtd: 0.040 }
        ]
    },
    {
        produto: "Batata G, bacon e cheddar",
        ingredientes: [
            { nome: "Batata Congelada", qtd: 0.400 }, // 400g
            { nome: "Bacon Fatiado", qtd: 0.050 },
            { nome: "Cheddar Cremoso", qtd: 0.060 }
        ]
    },
    {
        produto: "Coxinha",
        ingredientes: [ { nome: "Massa de Coxinha", qtd: 0.100 } ]
    }
];

db.serialize(() => {
    console.log("📦 Limpando estoque antigo...");
    db.run("DELETE FROM ingredientes");
    db.run("DELETE FROM ficha_tecnica");
    db.run("DELETE FROM sqlite_sequence WHERE name='ingredientes'");
    db.run("DELETE FROM sqlite_sequence WHERE name='ficha_tecnica'");

    console.log("🥬 Cadastrando ingredientes...");
    const stmtIng = db.prepare("INSERT INTO ingredientes (nome, unidade, quantidade) VALUES (?, ?, ?)");
    ingredientes.forEach(i => {
        stmtIng.run(i.nome, i.unidade, i.qtd);
    });
    stmtIng.finalize();

    console.log("📝 Vinculando Receitas (Isso pode demorar um pouquinho)...");
    
    // Processo um por um para garantir a ordem
    // 1. Pega ID do Produto -> 2. Pega ID do Ingrediente -> 3. Salva na Ficha Técnica
    
    db.all("SELECT id, nome FROM produtos", (err, prods) => {
        db.all("SELECT id, nome FROM ingredientes", (err, ings) => {
            
            const mapProdutos = {};
            prods.forEach(p => mapProdutos[p.nome.toLowerCase().trim()] = p.id);
            
            const mapIngredientes = {};
            ings.forEach(i => mapIngredientes[i.nome.toLowerCase().trim()] = i.id);

            const stmtFicha = db.prepare("INSERT INTO ficha_tecnica (produtoId, ingredienteId, quantidade) VALUES (?, ?, ?)");
            
            receitas.forEach(receita => {
                const prodId = mapProdutos[receita.produto.toLowerCase().trim()];
                
                if (prodId) {
                    console.log(`✅ Criando receita para: ${receita.produto}`);
                    receita.ingredientes.forEach(itemReceita => {
                        const ingId = mapIngredientes[itemReceita.nome.toLowerCase().trim()];
                        if (ingId) {
                            stmtFicha.run(prodId, ingId, itemReceita.qtd);
                        } else {
                            console.log(`   ⚠️ Ingrediente não encontrado: ${itemReceita.nome}`);
                        }
                    });
                } else {
                    console.log(`   ❌ Produto não encontrado no cadastro: ${receita.produto}`);
                }
            });
            stmtFicha.finalize();
            console.log("\n✨ CONCLUÍDO! Estoque abastecido e receitas cadastradas.");
        });
    });
});