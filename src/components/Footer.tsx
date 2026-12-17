import React from 'react';
import { Link } from 'react-router-dom';
import { VoidKeyLogo } from './VoidKeyLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#FAFAF9] border-t border-[#E4E4E7] py-8 px-6">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#52525B]">
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:opacity-85 transition-opacity">
            <VoidKeyLogo size={18} variant="full" color="dark" />
          </Link>
          <span className="text-[#D4D4D8]" aria-hidden="true">
            ·
          </span>
          <a
            href="https://github.com/shresthbhargava/VoidKey"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#18181B] transition-colors"
          >
            GitHub
          </a>
        </div>

        <div>Built by Shresth Bhargava</div>
      </div>
    </footer>
  );
};

export default Footer;
