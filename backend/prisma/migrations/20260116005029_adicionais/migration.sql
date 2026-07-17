-- AlterTable
ALTER TABLE "ItemPedido" ADD COLUMN "adicionaisDescricao" TEXT;

-- CreateTable
CREATE TABLE "Adicional" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "preco" REAL NOT NULL,
    "ingredienteId" INTEGER NOT NULL,
    "quantidade" REAL NOT NULL,
    CONSTRAINT "Adicional_ingredienteId_fkey" FOREIGN KEY ("ingredienteId") REFERENCES "Ingrediente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
