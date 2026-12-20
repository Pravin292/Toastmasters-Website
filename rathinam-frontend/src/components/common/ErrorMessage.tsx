import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorMessageProps {
  message: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message }) => (
  <div className="error-message" role="alert">
    <AlertCircle size={18} aria-hidden="true" />
    <span>{message}</span>
  </div>
);
