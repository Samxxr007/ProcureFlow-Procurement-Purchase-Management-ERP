import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Role } from '@procureflow/shared';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/AppShell';

// Auth Pages
import { Login } from './pages/auth/Login';

// ERP Pages
import { Dashboard } from './pages/erp/Dashboard';
import { PurchaseRequests } from './pages/erp/PurchaseRequests';
import { CreatePurchaseRequest } from './pages/erp/CreatePurchaseRequest';
import { PurchaseRequestDetails } from './pages/erp/PurchaseRequestDetails';
import { ApprovalQueue } from './pages/erp/ApprovalQueue';
import { Suppliers } from './pages/erp/Suppliers';
import { PurchaseOrders } from './pages/erp/PurchaseOrders';
import { GoodsReceipts } from './pages/erp/GoodsReceipts';
import { Invoices } from './pages/erp/Invoices';
import { Payments } from './pages/erp/Payments';
import { AuditLog } from './pages/erp/AuditLog';
import { Users } from './pages/erp/Users';

// Quality Lab Pages
import { QAOverview } from './pages/qa/QAOverview';
import { AuthorizationLab } from './pages/qa/AuthorizationLab';
import { GitHubQuality } from './pages/qa/GitHubQuality';
import { RegressionIntelligence } from './pages/qa/RegressionIntelligence';
import { ExecutionHistory } from './pages/qa/ExecutionHistory';
import { DefectRepository } from './pages/qa/DefectRepository';
import { QualityReports } from './pages/qa/QualityReports';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F3F5F1] flex items-center justify-center font-mono text-xs text-[#727D75]">
        Initializing ProcureFlow session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const RoleRoute: React.FC<{ children: React.ReactNode; roles: string[] }> = ({ children, roles }) => {
  const { user } = useAuth();
  return user && (user.role === Role.ADMIN || roles.includes(user.role)) ? <>{children}</> : <Navigate to="/" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            {/* ERP Routes */}
            <Route path="/" element={<Dashboard />} />
            <Route path="/purchase-requests" element={<PurchaseRequests />} />
            <Route path="/purchase-requests/new" element={<CreatePurchaseRequest />} />
            <Route path="/purchase-requests/:id" element={<PurchaseRequestDetails />} />
            <Route path="/approvals" element={<RoleRoute roles={[Role.MANAGER]}><ApprovalQueue /></RoleRoute>} />
            <Route path="/suppliers" element={<RoleRoute roles={[Role.PROCUREMENT, Role.FINANCE]}><Suppliers /></RoleRoute>} />
            <Route path="/purchase-orders" element={<RoleRoute roles={[Role.PROCUREMENT, Role.FINANCE]}><PurchaseOrders /></RoleRoute>} />
            <Route path="/goods-receipts" element={<RoleRoute roles={[Role.PROCUREMENT, Role.FINANCE]}><GoodsReceipts /></RoleRoute>} />
            <Route path="/invoices" element={<RoleRoute roles={[Role.FINANCE]}><Invoices /></RoleRoute>} />
            <Route path="/payments" element={<RoleRoute roles={[Role.FINANCE]}><Payments /></RoleRoute>} />
            <Route path="/audit-log" element={<RoleRoute roles={[]}><AuditLog /></RoleRoute>} />
            <Route path="/users" element={<RoleRoute roles={[]}><Users /></RoleRoute>} />

            {/* Quality Lab Routes */}
            <Route path="/qa" element={<RoleRoute roles={[]}><QAOverview /></RoleRoute>} />
            <Route path="/qa/authorization" element={<RoleRoute roles={[]}><AuthorizationLab /></RoleRoute>} />
            <Route path="/qa/github" element={<RoleRoute roles={[]}><GitHubQuality /></RoleRoute>} />
            <Route path="/qa/regression" element={<RoleRoute roles={[]}><RegressionIntelligence /></RoleRoute>} />
            <Route path="/qa/execution" element={<RoleRoute roles={[]}><ExecutionHistory /></RoleRoute>} />
            <Route path="/qa/defects" element={<RoleRoute roles={[]}><DefectRepository /></RoleRoute>} />
            <Route path="/qa/reports" element={<RoleRoute roles={[]}><QualityReports /></RoleRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};
