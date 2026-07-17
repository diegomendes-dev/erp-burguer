/*
  Warnings:

  - You are about to drop the column `clienteTelefone` on the `Pedido` table. All the data in the column will be lost.
  - Made the column `clienteNome` on table `Pedido` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Pedido" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "clienteNome" TEXT NOT NULL,
    "tipoEntrega" TEXT NOT NULL DEFAULT 'BALCAO',
    "telefone" TEXT,
    "endereco" TEXT,
    "taxaEntrega" REAL NOT NULL DEFAULT 0.0,
    "status" TEXT NOT NULL,
    "total" REAL NOT NULL,
    "dataCriacao" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Pedido" ("clienteNome", "dataCriacao", "id", "status", "total") SELECT "clienteNome", "dataCriacao", "id", "status", "total" FROM "Pedido";
DROP TABLE "Pedido";
ALTER TABLE "new_Pedido" RENAME TO "Pedido";
PRAGMA foreign_key_check;
PRAGMA foreign_keys=ON;
