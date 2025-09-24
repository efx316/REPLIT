// Square Web Payments SDK integration
// This file provides utilities for integrating Square's payment system

export interface SquarePaymentMethod {
  type: 'card' | 'googlepay' | 'applepay';
  token: string;
}

export interface SquarePaymentForm {
  applicationId: string;
  locationId: string;
  environment: 'sandbox' | 'production';
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  idempotencyKey: string;
  sourceId: string;
  billingContact?: {
    givenName?: string;
    familyName?: string;
    email?: string;
    phone?: string;
    addressLines?: string[];
    city?: string;
    state?: string;
    postalCode?: string;
    countryCode?: string;
  };
  shippingContact?: {
    givenName?: string;
    familyName?: string;
    email?: string;
    phone?: string;
    addressLines?: string[];
    city?: string;
    state?: string;
    postalCode?: string;
    countryCode?: string;
  };
}

export class SquarePaymentService {
  private applicationId: string;
  private locationId: string;
  private environment: 'sandbox' | 'production';

  constructor() {
    // Get Square configuration from environment variables
    this.applicationId = import.meta.env.VITE_SQUARE_APPLICATION_ID || process.env.SQUARE_APPLICATION_ID || 'sandbox-sq0idb-_placeholder_';
    this.locationId = import.meta.env.VITE_SQUARE_LOCATION_ID || process.env.SQUARE_LOCATION_ID || 'L_placeholder_';
    this.environment = (import.meta.env.VITE_SQUARE_ENVIRONMENT || process.env.SQUARE_ENVIRONMENT || 'sandbox') as 'sandbox' | 'production';
  }

  /**
   * Initialize Square Web Payments SDK
   */
  async initializePayments() {
    if (typeof window === 'undefined') {
      throw new Error('Square Payments SDK can only be initialized in browser environment');
    }

    // Load Square Web Payments SDK if not already loaded
    if (!window.Square) {
      await this.loadSquareSDK();
    }

    try {
      const payments = window.Square.payments(this.applicationId, this.locationId);
      return payments;
    } catch (error) {
      console.error('Failed to initialize Square Payments:', error);
      throw new Error('Failed to initialize payment system');
    }
  }

  /**
   * Load Square Web Payments SDK script
   */
  private loadSquareSDK(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.Square) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = this.environment === 'production' 
        ? 'https://web.squarecdn.com/v1/square.js'
        : 'https://sandbox.web.squarecdn.com/v1/square.js';
      
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Square SDK'));
      
      document.head.appendChild(script);
    });
  }

  /**
   * Create a card payment form
   */
  async createCardPaymentForm(containerId: string) {
    const payments = await this.initializePayments();
    
    try {
      const card = await payments.card();
      await card.attach(`#${containerId}`);
      return card;
    } catch (error) {
      console.error('Failed to create card payment form:', error);
      throw new Error('Failed to create payment form');
    }
  }

  /**
   * Create Google Pay button
   */
  async createGooglePayButton(containerId: string, paymentRequest: any) {
    const payments = await this.initializePayments();
    
    try {
      const googlePay = await payments.googlePay(paymentRequest);
      await googlePay.attach(`#${containerId}`);
      return googlePay;
    } catch (error) {
      console.error('Failed to create Google Pay button:', error);
      throw new Error('Google Pay is not available');
    }
  }

  /**
   * Create Apple Pay button
   */
  async createApplePayButton(containerId: string, paymentRequest: any) {
    const payments = await this.initializePayments();
    
    try {
      const applePay = await payments.applePay(paymentRequest);
      await applePay.attach(`#${containerId}`);
      return applePay;
    } catch (error) {
      console.error('Failed to create Apple Pay button:', error);
      throw new Error('Apple Pay is not available');
    }
  }

  /**
   * Tokenize payment method
   */
  async tokenizePayment(paymentMethod: any): Promise<SquarePaymentMethod> {
    try {
      const result = await paymentMethod.tokenize();
      
      if (result.status === 'OK') {
        return {
          type: result.details?.method || 'card',
          token: result.token,
        };
      } else {
        throw new Error(result.errors?.[0]?.message || 'Tokenization failed');
      }
    } catch (error) {
      console.error('Failed to tokenize payment:', error);
      throw new Error('Payment processing failed');
    }
  }

  /**
   * Process payment on the backend
   */
  async processPayment(paymentData: PaymentRequest): Promise<any> {
    try {
      const response = await fetch('/api/payments/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Payment processing failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Payment processing error:', error);
      throw error;
    }
  }

  /**
   * Generate a unique idempotency key for payment requests
   */
  generateIdempotencyKey(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Format amount for Square API (amount in cents)
   */
  formatAmount(amount: number): number {
    return Math.round(amount * 100);
  }

  /**
   * Validate payment form
   */
  validatePaymentData(paymentData: Partial<PaymentRequest>): string[] {
    const errors: string[] = [];

    if (!paymentData.amount || paymentData.amount <= 0) {
      errors.push('Amount must be greater than 0');
    }

    if (!paymentData.currency) {
      errors.push('Currency is required');
    }

    if (!paymentData.sourceId) {
      errors.push('Payment method is required');
    }

    return errors;
  }

  /**
   * Get supported countries for Apple Pay
   */
  getApplePaySupportedCountries(): string[] {
    return ['AU', 'US', 'CA', 'GB', 'FR', 'DE', 'JP', 'ES', 'IT', 'NL', 'SE', 'CH'];
  }

  /**
   * Get supported countries for Google Pay
   */
  getGooglePaySupportedCountries(): string[] {
    return ['AU', 'US', 'CA', 'GB', 'FR', 'DE', 'JP', 'ES', 'IT', 'NL', 'SE', 'CH', 'IN', 'BR'];
  }
}

// Global Square SDK type declarations
declare global {
  interface Window {
    Square: any;
  }
}

// Default export for easy importing
export const squarePaymentService = new SquarePaymentService();

// Utility functions for common payment operations
export const formatCurrency = (amount: number, currency: string = 'AUD'): string => {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: currency,
  }).format(amount);
};

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePostalCode = (postalCode: string, countryCode: string = 'AU'): boolean => {
  if (countryCode === 'AU') {
    // Australian postal code format: 4 digits
    return /^\d{4}$/.test(postalCode);
  }
  // Add more country-specific validations as needed
  return postalCode.length >= 3;
};

export const formatPhoneNumber = (phoneNumber: string, countryCode: string = 'AU'): string => {
  // Remove all non-digit characters
  const digits = phoneNumber.replace(/\D/g, '');
  
  if (countryCode === 'AU') {
    // Australian phone number formatting
    if (digits.length === 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)} ${digits.slice(6)}`;
    } else if (digits.length === 8) {
      return `${digits.slice(0, 4)} ${digits.slice(4)}`;
    }
  }
  
  return phoneNumber;
};
