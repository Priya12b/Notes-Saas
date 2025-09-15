// /pages/index.js
import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/router';

export default function Login() {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('password');
  const [err,setErr]=useState('');
  const router = useRouter();

  const doLogin = async (e) => {
    e.preventDefault();
    try {
      const r = await axios.post('/api/auth/login', { email, password });
      localStorage.setItem('token', r.data.token);
      localStorage.setItem('email', r.data.email);
      localStorage.setItem('role', r.data.role);
      localStorage.setItem('tenant', r.data.tenant);
      router.push('/notes');
    } catch (err) {
      setErr(err?.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div style={{ maxWidth:600, margin:'50px auto', padding:20 }}>
      <h1>Notes SaaS — Login</h1>
      <form onSubmit={doLogin}>
        <div>
          <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} style={{width:'100%'}} />
        </div>
        <div>
          <input placeholder="password" value={password} onChange={e=>setPassword(e.target.value)} style={{width:'100%'}} />
        </div>
        <button type="submit">Login</button>
        <div style={{color:'red'}}>{err}</div>
      </form>
      <p>Use: admin@acme.test / user@acme.test / admin@globex.test / user@globex.test (password: password)</p>
    </div>
  );
}
