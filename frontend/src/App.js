import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import CustomerDetail from './components/CustomerDetail';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <nav className="navbar">
          <div className="nav-brand">
            <h1>Airr 3.0 - Renewal Sentinel</h1>
          </div>
          <div className="nav-links">
            <Link to="/">Dashboard</Link>
          </div>
        </nav>
        
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/customer/:id" element={<CustomerDetail />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;