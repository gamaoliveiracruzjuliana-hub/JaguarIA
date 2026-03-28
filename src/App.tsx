/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import Chat from './components/Chat';

export default function App() {
  return (
    <div className="min-h-screen bg-[#f0f0f0] selection:bg-neon-green selection:text-brutal-black">
      {/* Background Pattern */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03]" 
           style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
      
      <main className="relative z-10">
        <Chat />
      </main>
    </div>
  );
}
