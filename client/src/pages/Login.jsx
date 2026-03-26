import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      localStorage.setItem('token', data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass">
        <h2>Welcome Back</h2>
        {error && <p className="error-message">{error}</p>}
        <form onSubmit={handleLogin} className="auth-form">
          <input type="email" placeholder="Email Address" required value={email} onChange={e => setEmail(e.target.value)} className="auth-input" />
          <input type="password" placeholder="Password" required value={password} onChange={e => setPassword(e.target.value)} className="auth-input" />
          <button type="submit" className="primary-btn">Sign In</button>
        </form>
        <p className="auth-footer">Don't have an account? <Link to="/signup" className="auth-link">Sign up here</Link></p>
      </div>
    </div>
  );
}
