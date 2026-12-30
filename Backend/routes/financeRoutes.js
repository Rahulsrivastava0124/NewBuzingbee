const express = require("express");
const { protectAdmin, requireBills, requireSuper, requireAccess } = require("../middleware/authMiddleware");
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
// Either kind of client gets in here; which ones: clientScope and kindNotAllowed
const clients = (action) => requireAccess(`companyClients.${action}`, `personalClients.${action}`);

// Overview + due-date notifications
router.get("/summary", wallet.getFinanceSummary);
router.get("/notifications", requireAccess("invoices.read"), invoice.getNotifications);

// Clients
router.get("/clients", clients("read"), client.getClients);
router.post("/clients", clients("create"), client.createClient);
router.get("/clients/:id", clients("read"), client.getClient);
router.post("/clients/:id/documents", clients("update"), uploadDocument("file", "File"), client.uploadDocument);
router.get("/clients/:id/documents/:docId", clients("read"), client.getDocument);
router.delete("/clients/:id/documents/:docId", clients("update"), client.deleteDocument);
router.get("/clients/:id/ledger", clients("read"), client.getClientLedger);
router.put("/clients/:id", clients("update"), client.updateClient);
router.delete("/clients/:id", clients("delete"), client.deleteClient);

// Services master list: everyone with bills picks from it, only the super admin edits it
router.get("/services", service.getServices);
router.post("/services", requireSuper, service.createService);
router.put("/services/:id", requireSuper, service.updateService);
router.delete("/services/:id", requireSuper, service.deleteService);

// Invoices + payments
router.get("/invoices", requireAccess("invoices.read"), invoice.getInvoices);
router.post("/invoices", requireAccess("invoices.create"), invoice.createInvoice);
router.get("/invoices/:id", requireAccess("invoices.read"), invoice.getInvoiceById);
router.put("/invoices/:id", requireAccess("invoices.update"), invoice.updateInvoice);
router.delete("/invoices/:id", requireAccess("invoices.delete"), invoice.deleteInvoice);
router.post("/invoices/:id/stop-repeat", requireAccess("invoices.update"), invoice.stopRepeatBilling);
router.post("/invoices/:id/payments", requireAccess("payments.create"), invoice.addPayment);
router.post("/invoices/:id/whatsapp", requireAccess("invoices.update"), uploadDocument("file", "Invoice PDF"), invoice.sendInvoiceWhatsApp);
router.get("/payments", requireAccess("invoices.read"), invoice.getPayments);
router.delete("/payments/:id", requireAccess("payments.delete"), invoice.deletePayment);

// Expenses
router.get("/expenses", requireAccess("expenses.read"), expense.getExpenses);
router.post("/expenses", requireAccess("expenses.create"), expense.createExpense);
router.put("/expenses/:id", requireAccess("expenses.update"), expense.updateExpense);
router.delete("/expenses/:id", requireAccess("expenses.update"), expense.deleteExpense);
router.post("/expenses/:id/approve", requireSuper, expense.approveExpense);
router.post("/expenses/:id/reject", requireSuper, expense.rejectExpense);
router.post("/expenses/:id/cancel", requireAccess("expenses.update"), expense.cancelExpense);
router.get("/expenses/:id/invoice", requireAccess("expenses.read"), expense.getExpenseInvoice);
router.post("/expenses/:id/invoice", requireAccess("expenses.create", "expenses.update"), uploadInvoice("invoice"), expense.uploadExpenseInvoice);
router.delete("/expenses/:id/invoice", requireAccess("expenses.update"), expense.deleteExpenseInvoice);

// Per-person expense wallets: super admin pays people, everyone sees their own
router.get("/expense-wallets", requireSuper, expenseWallet.getExpenseWallets);
router.get("/expense-wallets/me", requireAccess("expenses.read", "wallet.read"), expenseWallet.getMyExpenseWallet);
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
router.get("/wallet", requireAccess("wallet.read"), wallet.getLedger);
// Manual entries change the company wallet, which only the super admin sees
router.post("/wallet", requireSuper, wallet.addManualEntry);
router.delete("/wallet/:id", requireSuper, wallet.deleteManualEntry);

module.exports = router;
