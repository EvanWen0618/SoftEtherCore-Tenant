import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Servers from './pages/Servers';
import Hubs from './pages/Hubs';
import Cascades from './pages/Cascades';
import Organizations from './pages/Organizations';
import Roles from './pages/Roles';
import AuditLogs from './pages/AuditLogs';
import Layout from './components/Layout';
import { getAuth } from './services/api';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const auth = getAuth();
  return auth.token ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="servers" element={<Servers />} />
          <Route path="hubs" element={<Hubs />} />
          <Route path="cascades" element={<Cascades />} />
          <Route path="organizations" element={<Organizations />} />
          <Route path="roles" element={<Roles />} />
          <Route path="audit" element={<AuditLogs />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
