-- CreateTable
CREATE TABLE "Caixa" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dataAbertura" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataFechamento" DATETIME,
    "saldoInicial" REAL NOT NULL,
    "saldoFinalInformado" REAL,
    "saldoCalculado" REAL,
    "quebraDeCaixa" REAL,
    "status" TEXT NOT NULL DEFAULT 'ABERTO'
);
