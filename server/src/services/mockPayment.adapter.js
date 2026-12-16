import crypto from 'crypto';

/**
 * Mock Payment Gateway Adapter
 *
 * Simulates third-party payment gateway orchestration (order creation, payment verification,
 * and refunds) in an isolated, secure mock environment without real money or external credentials.
 */

class MockPaymentAdapter {
  constructor() {
    this.forcedMockState = null; // Used for runtime overrides or automated tests
  }

  /**
   * Set override for mock environment (primarily used in automated test verification)
   * @param {boolean|null} allowed
   */
  setMockAllowedOverride(allowed) {
    this.forcedMockState = allowed;
  }

  /**
   * Verifies if mock payment simulation is permitted in the current runtime environment.
   * Prohibits unrestricted mock payment processing in production unless explicitly flagged.
   * @returns {boolean}
   */
  isMockAllowed() {
    if (this.forcedMockState !== null) {
      return this.forcedMockState;
    }

    const allowMockFlag = process.env.ALLOW_MOCK_PAYMENTS;
    const isProd = process.env.NODE_ENV === 'production';

    // In production, mock simulation is STRICTLY disabled unless explicitly set to 'true'
    if (isProd) {
      return allowMockFlag === 'true';
    }

    // In non-production environments (test/development), disabled if explicitly set to 'false'
    if (allowMockFlag === 'false') {
      return false;
    }

    return true; // Default true only in dev/test
  }

  /**
   * Generate unique mock order ID (resembles Razorpay order_*)
   * @returns {string}
   */
  generateMockOrderId() {
    const randomHex = crypto.randomUUID().replace(/-/g, '').slice(0, 14);
    return `order_mock_${Date.now()}_${randomHex}`;
  }

  /**
   * Generate unique mock payment ID (resembles Razorpay pay_*)
   * @param {boolean} isSuccess
   * @returns {string}
   */
  generateMockPaymentId(isSuccess = true) {
    const prefix = isSuccess ? 'pay_mock_' : 'pay_fail_';
    const randomHex = crypto.randomUUID().replace(/-/g, '').slice(0, 14);
    return `${prefix}${Date.now()}_${randomHex}`;
  }

  /**
   * Generate unique transaction ID
   * @returns {string}
   */
  generateTransactionId() {
    const randomHex = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    return `txn_mock_${Date.now()}_${randomHex}`;
  }

  /**
   * Generate unique mock refund ID (resembles rfnd_*)
   * @returns {string}
   */
  generateMockRefundId() {
    const randomHex = crypto.randomUUID().replace(/-/g, '').slice(0, 14);
    return `rfnd_mock_${Date.now()}_${randomHex}`;
  }

  /**
   * Create a simulated gateway order
   * @param {Object} params
   * @returns {Object} Mock order details
   */
  createOrder({ amount, currency = 'INR', bookingId }) {
    if (!this.isMockAllowed()) {
      const error = new Error('Mock payment simulation is disabled in this environment.');
      error.statusCode = 403;
      throw error;
    }

    const mockOrderId = this.generateMockOrderId();

    return {
      success: true,
      mockOrderId,
      amount,
      currency,
      bookingId,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Process a simulated payment transaction.
   * Simulation outcome is determined by backend control logic.
   *
   * @param {Object} params
   * @returns {Object} Structured payment result
   */
  processPayment({
    mockOrderId,
    amount,
    currency = 'INR',
    paymentMethod,
    simulationOutcome = 'SUCCESS',
    failureReason = null,
  }) {
    if (!this.isMockAllowed()) {
      const error = new Error('Mock payment simulation is disabled in this environment.');
      error.statusCode = 403;
      throw error;
    }

    const isSuccess = simulationOutcome !== 'FAIL';

    if (isSuccess) {
      const mockPaymentId = this.generateMockPaymentId(true);
      const transactionId = this.generateTransactionId();

      return {
        success: true,
        status: 'SUCCESS',
        mockOrderId,
        mockPaymentId,
        transactionId,
        amount,
        currency,
        paymentMethod,
        processedAt: new Date().toISOString(),
      };
    } else {
      const mockPaymentId = this.generateMockPaymentId(false);
      const reason =
        failureReason || 'Simulated bank authorization decline (insufficient funds/test failure)';

      return {
        success: false,
        status: 'FAILED',
        mockOrderId,
        mockPaymentId,
        failureReason: reason,
        amount,
        currency,
        paymentMethod,
        processedAt: new Date().toISOString(),
      };
    }
  }

  /**
   * Simulate payment refund
   * @param {Object} params
   * @returns {Object}
   */
  processRefund({ mockPaymentId, amount, reason }) {
    if (!this.isMockAllowed()) {
      const error = new Error('Mock payment simulation is disabled in this environment.');
      error.statusCode = 403;
      throw error;
    }

    const refundId = this.generateMockRefundId();

    return {
      success: true,
      refundId,
      mockPaymentId,
      amount,
      reason: reason || 'Administrative simulated refund',
      refundedAt: new Date().toISOString(),
    };
  }
}

export const mockPaymentAdapter = new MockPaymentAdapter();
export default mockPaymentAdapter;

