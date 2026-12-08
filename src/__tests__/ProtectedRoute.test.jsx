import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: mockUseAuth,
}));

import ProtectedRoute from '../components/auth/ProtectedRoute';

function renderWithRoutes(initialPath, allowedRoles) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/donor" element={<div>Donor Home</div>} />
        <Route path="/requester" element={<div>Requester Home</div>} />
        <Route path="/coordinator" element={<div>Coordinator Home</div>} />
        <Route
          path="/protected"
          element={
            <ProtectedRoute allowedRoles={allowedRoles}>
              <div>Protected Content</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute role guards', () => {
  it('renders loading spinner while auth session is initializing', () => {
    mockUseAuth.mockReturnValue({ loading: true, isAuthenticated: false, user: null });
    renderWithRoutes('/protected', ['donor']);
    expect(screen.getByText('Loading session...')).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors to /login', () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: false, user: null });
    renderWithRoutes('/protected', ['donor']);
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects an authenticated user with the wrong role to their role home', () => {
    mockUseAuth.mockReturnValue({
      loading: false,
      isAuthenticated: true,
      user: { id: 'u-1', role: 'donor' },
    });
    renderWithRoutes('/protected', ['coordinator']);
    expect(screen.getByText('Donor Home')).toBeInTheDocument();
  });

  it('renders children when user role matches allowedRoles', () => {
    mockUseAuth.mockReturnValue({
      loading: false,
      isAuthenticated: true,
      user: { id: 'u-2', role: 'coordinator' },
    });
    renderWithRoutes('/protected', ['coordinator']);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
});
