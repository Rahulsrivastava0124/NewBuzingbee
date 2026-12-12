const express = require("express");
const { protectAdmin, requireBills, requireSuper } = require("../middleware/authMiddleware");
const client = require("../controllers/clientController");
const invoice = require("../controllers/invoiceController");
const expense = require("../controllers/expenseController");
const expenseWallet = require("../controllers/expenseWalletController");
const wallet = require("../controllers/walletController");
const loan = require("../controllers/loanController");
const service = require("../controllers/serviceController");
const { uploadDocument, uploadInvoice } = require("../middleware/uploadMiddleware");

const router = express.Router();

// Every finance route needs a signed-in user the super admin allowed to see bills
router.use(protectAdmin, requireBills);

// Overview + due-date notifications
router.get("/summary", wallet.getFinanceSummary);
router.get("/notifications", invoice.getNotifications);

// Clients
router.get("/clients", client.getClients);
router.post("/clients", client.createClient);
router.get("/clients/:id", client.getClient);
router.post("/clients/:id/documents", uploadDocument("file", "File"), client.uploadDocument);
router.get("/clients/:id/documents/:docId", client.getDocument);
router.delete("/clients/:id/documents/:docId", client.deleteDocument);
router.get("/clients/:id/ledger", client.getClientLedger);
router.put("/clients/:id", client.updateClient);
router.delete("/clients/:id", client.deleteClient);

// Services master list: everyone with bills picks from it, only the super admin edits it
router.get("/services", service.getServices);
router.post("/services", requireSuper, service.createService);
router.put("/services/:id", requireSuper, service.updateService);
router.delete("/services/:id", requireSuper, service.deleteService);

// Invoices + payments
router.get("/invoices", invoice.getInvoices);
router.post("/invoices", invoice.createInvoice);
router.get("/invoices/:id", invoice.getInvoiceById);
router.put("/invoices/:id", invoice.updateInvoice);
router.delete("/invoices/:id", invoice.deleteInvoice);
router.post("/invoices/:id/stop-repeat", invoice.stopRepeatBilling);
router.post("/invoices/:id/payments", invoice.addPayment);
router.post("/invoices/:id/whatsapp", uploadDocument("file", "Invoice PDF"), invoice.sendInvoiceWhatsApp);
router.get("/payments", invoice.getPayments);
router.delete("/payments/:id", invoice.deletePayment);

// Expenses
router.get("/expenses", expense.getExpenses);
router.post("/expenses", expense.createExpense);
router.put("/expenses/:id", expense.updateExpense);
router.delete("/expenses/:id", expense.deleteExpense);
router.post("/expenses/:id/approve", requireSuper, expense.approveExpense);
router.post("/expenses/:id/reject", requireSuper, expense.rejectExpense);
router.post("/expenses/:id/cancel", expense.cancelExpense);
router.get("/expenses/:id/invoice", expense.getExpenseInvoice);
router.post("/expenses/:id/invoice", uploadInvoice("invoice"), expense.uploadExpenseInvoice);
router.delete("/expenses/:id/invoice", expense.deleteExpenseInvoice);

// Per-person expense wallets: super admin pays people, everyone sees their own
router.get("/expense-wallets", requireSuper, expenseWallet.getExpenseWallets);
router.get("/expense-wallets/me", expenseWallet.getMyExpenseWallet);
router.post("/expense-wallets/:id/pay", requireSuper, expenseWallet.payExpenseWallet);

// Loans (taken or given) + repayments move company money and are mirrored in the
// company wallet, so only the super admin sees or changes them
router.get("/loans", requireSuper, loan.getLoans);
router.post("/loans", requireSuper, loan.createLoan);
router.put("/loans/:id", requireSuper, loan.updateLoan);
router.delete("/loans/:id", requireSuper, loan.deleteLoan);
router.post("/loans/:id/repayments", requireSuper, loan.addRepayment);
router.delete("/loans/:id/repayments/:repaymentId", requireSuper, loan.deleteRepayment);

// Wallet ledger
router.get("/wallet", wallet.getLedger);
// Manual entries change the company wallet, which only the super admin sees
router.post("/wallet", requireSuper, wallet.addManualEntry);
router.delete("/wallet/:id", requireSuper, wallet.deleteManualEntry);

module.exports = router;
