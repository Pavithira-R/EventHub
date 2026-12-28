/**
 * Test environment. Import this before any application module.
 * NODE_ENV=test stops the server from opening its own port.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secret-used-only-by-the-automated-tests';
