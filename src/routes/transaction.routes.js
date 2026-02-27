const { Router } = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const transactionController = require("../controllers/transaction.controller")

const transactionRoutes = Router();

/**
 * - POST /api/transactions/
 * - Create a new transaction
 */

transactionRoutes.post("/", authMiddleware.authMiddleware, transactionController.createTransaction)


/**
 * - POST /api/transactions/system/initial-funds
 * - Create initial funds transaction from system user
 */
transactionRoutes.post("/system/initial-funds", authMiddleware.authSystemUserMiddleware, transactionController.createInitialFundsTransaction)

/**
 * - GET /api/transactions/
 * - Fetch transactions for logged in user
 */
transactionRoutes.get("/", authMiddleware.authMiddleware, transactionController.getUserTransactions)

/**
 * - POST /api/transactions/deposit
 * - Add funds to an account (User accessible simulation)
 */
transactionRoutes.post("/deposit", authMiddleware.authMiddleware, transactionController.deposit)

module.exports = transactionRoutes;