/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Cpu } from 'lucide-react';

export default function Logo() {
  return (
    <div id="app-logo" className="flex items-center gap-2">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-200">
        <Cpu className="h-5 w-5" />
      </div>
      <div>
        <h1 className="font-sans font-bold text-lg tracking-tight text-gray-900 leading-none">
          Interview<span className="text-indigo-600">OS</span>
        </h1>
        <p className="font-mono text-[9px] font-medium text-gray-400 tracking-wider uppercase leading-none mt-1">
          Agentic Recruitment Platform
        </p>
      </div>
    </div>
  );
}
