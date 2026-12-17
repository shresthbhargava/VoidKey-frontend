import React from 'react';
import { Link } from 'react-router-dom';
import { VoidKeyLogo } from './VoidKeyLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#F8F8F9] border-t border-neutral-200/80 py-16 px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <VoidKeyLogo size={28} variant="full" color="dark" />
            <p className="text-sm text-neutral-500 max-w-sm leading-relaxed font-normal">
              Forms that show the right questions to each person and flag duplicate and spam answers for you. Anonymous reporting built in; no outside AI services.
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Platform
            </div>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/" className="hover:text-neutral-950 transition-colors">
                  Overview
                </Link>
              </li>
              <li>
                <a href="#features" className="hover:text-neutral-950 transition-colors">
                  Features & AST Logic
                </a>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-neutral-950 transition-colors">
                  My forms
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Account
            </div>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/auth?mode=login" className="hover:text-neutral-950 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=signup" className="hover:text-neutral-950 transition-colors">
                  Create Free Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-neutral-200/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-neutral-900 inline-block" />
            <span>VoidKey Engine Core v2.4</span>
          </div>
          <div>
            Built with React, TypeScript & Java Spring Boot
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
