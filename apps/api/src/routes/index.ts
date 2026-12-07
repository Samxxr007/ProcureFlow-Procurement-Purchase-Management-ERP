import { GitHubAuthController } from '../controllers/GitHubAuthController';
import { GitHubQualityController } from '../controllers/GitHubQualityController';
import { Router } from 'express';
import { AuthController, UserController } from '../controllers/AuthController';
import { PurchaseRequestController, ApprovalController } from '../controllers/PurchaseRequestController';
import {
  SupplierController,
  ProductController,
  PurchaseOrderController,
  GoodsReceiptController,
  InvoiceController,
  PaymentController,
  AuditController,
  DashboardController,
} from '../controllers/ERPControllers';
import { QAController } from '../controllers/QAController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { Role } from '@procureflow/shared';

const router = Router();

// --- Auth Routes ---
router.get('/auth/github/status', GitHubAuthController.status);
router.get('/auth/github/start', GitHubAuthController.start);
router.get('/auth/github/callback', GitHubAuthController.callback);
router.post('/auth/github/exchange', GitHubAuthController.exchange);
router.post('/auth/login', AuthController.login);
router.post('/auth/logout', authenticateToken, AuthController.logout);
router.post('/auth/refresh', AuthController.refresh);
router.get('/auth/me', authenticateToken, AuthController.me);

// --- User Management (Admin only) ---
router.get('/users', authenticateToken, requireRole(Role.ADMIN), UserController.list);
router.post('/users', authenticateToken, requireRole(Role.ADMIN), UserController.create);
router.get('/users/:id', authenticateToken, requireRole(Role.ADMIN), UserController.getById);
router.patch('/users/:id', authenticateToken, requireRole(Role.ADMIN), UserController.update);

// --- Dashboard ---
router.get('/dashboard/overview', authenticateToken, DashboardController.getOverview);

// --- Purchase Requests ---
router.get('/purchase-requests', authenticateToken, PurchaseRequestController.list);
router.post('/purchase-requests', authenticateToken, PurchaseRequestController.create);
router.get('/purchase-requests/:id', authenticateToken, PurchaseRequestController.getById);
router.patch('/purchase-requests/:id', authenticateToken, PurchaseRequestController.update);
router.post('/purchase-requests/:id/submit', authenticateToken, PurchaseRequestController.submit);
router.post('/purchase-requests/:id/transition', authenticateToken, PurchaseRequestController.transition);
router.post('/purchase-requests/:id/approve', authenticateToken, PurchaseRequestController.approve);
router.post('/purchase-requests/:id/reject', authenticateToken, PurchaseRequestController.reject);

// --- Approval Queue ---
router.get('/approvals/pending', authenticateToken, requireRole(Role.MANAGER, Role.ADMIN), ApprovalController.listPending);
router.post('/approvals/:id/decide', authenticateToken, requireRole(Role.MANAGER, Role.ADMIN), ApprovalController.decide);

// --- Suppliers ---
router.get('/suppliers', authenticateToken, SupplierController.list);
router.post('/suppliers', authenticateToken, requireRole(Role.PROCUREMENT, Role.ADMIN), SupplierController.create);
router.get('/suppliers/:id', authenticateToken, SupplierController.getById);
router.patch('/suppliers/:id', authenticateToken, requireRole(Role.PROCUREMENT, Role.ADMIN), SupplierController.update);

// --- Products ---
router.get('/products', authenticateToken, ProductController.list);
router.post('/products', authenticateToken, requireRole(Role.PROCUREMENT, Role.ADMIN), ProductController.create);
router.get('/products/:id', authenticateToken, ProductController.getById);

// --- Purchase Orders ---
router.get('/purchase-orders', authenticateToken, requireRole(Role.PROCUREMENT, Role.FINANCE), PurchaseOrderController.list);
router.post('/purchase-orders', authenticateToken, requireRole(Role.PROCUREMENT, Role.ADMIN), PurchaseOrderController.create);
router.get('/purchase-orders/:id', authenticateToken, requireRole(Role.PROCUREMENT, Role.FINANCE), PurchaseOrderController.getById);

// --- Goods Receipts ---
router.get('/goods-receipts', authenticateToken, requireRole(Role.PROCUREMENT, Role.FINANCE), GoodsReceiptController.list);
router.post('/goods-receipts', authenticateToken, requireRole(Role.PROCUREMENT, Role.ADMIN), GoodsReceiptController.create);
router.get('/goods-receipts/:id', authenticateToken, requireRole(Role.PROCUREMENT, Role.FINANCE), GoodsReceiptController.getById);

// --- Invoices ---
router.get('/invoices', authenticateToken, requireRole(Role.FINANCE), InvoiceController.list);
router.post('/invoices', authenticateToken, requireRole(Role.FINANCE, Role.ADMIN), InvoiceController.create);
router.get('/invoices/:id', authenticateToken, requireRole(Role.FINANCE), InvoiceController.getById);
router.post('/invoices/:id/verify', authenticateToken, requireRole(Role.FINANCE, Role.ADMIN), InvoiceController.verify);

// --- Payments ---
router.get('/payments', authenticateToken, requireRole(Role.FINANCE), PaymentController.list);
router.post('/payments', authenticateToken, requireRole(Role.FINANCE, Role.ADMIN), PaymentController.processPayment);
router.get('/payments/:id', authenticateToken, requireRole(Role.FINANCE), PaymentController.getById);

// --- Audit Events ---
router.get('/audit-events', authenticateToken, requireRole(Role.ADMIN), AuditController.list);

// --- Quality Lab API ---
router.get('/qa/github/status', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.status);
router.post('/qa/github/connect', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.connect);
router.delete('/qa/github/connection', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.disconnect);
router.post('/qa/github/analyze', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.analyze);
router.post('/qa/github/run', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.trigger);
router.get('/qa/github/history', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.history);
router.get('/qa/github/runs/:id', authenticateToken, requireRole(Role.ADMIN), GitHubQualityController.run);
router.get('/qa/overview', authenticateToken, requireRole(Role.ADMIN), QAController.getOverview);
router.get('/qa/scenarios', authenticateToken, requireRole(Role.ADMIN), QAController.listScenarios);
router.post('/qa/scenarios/run', authenticateToken, requireRole(Role.ADMIN), QAController.runScenarios);
router.get('/qa/runs', authenticateToken, requireRole(Role.ADMIN), QAController.listRuns);
router.get('/qa/runs/:id', authenticateToken, requireRole(Role.ADMIN), QAController.getRunById);
router.post('/qa/regression/run', authenticateToken, requireRole(Role.ADMIN), QAController.executeRegression);
router.get('/qa/regression/analyze', authenticateToken, requireRole(Role.ADMIN), QAController.analyzeRegression);
router.get('/qa/regression/git', authenticateToken, requireRole(Role.ADMIN), QAController.getGitAnalysis);
router.get('/qa/model/status', authenticateToken, requireRole(Role.ADMIN), QAController.getModelStatus);
router.post('/qa/model/train', authenticateToken, requireRole(Role.ADMIN), QAController.trainModel);
router.get('/qa/defects', authenticateToken, requireRole(Role.ADMIN), QAController.listDefects);
router.patch('/qa/defects/:id', authenticateToken, requireRole(Role.ADMIN), QAController.updateDefect);
router.get('/qa/reports/:type', authenticateToken, requireRole(Role.ADMIN), QAController.exportReport);

export default router;
