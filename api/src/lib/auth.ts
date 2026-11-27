import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { config } from '../config.js';
import { prisma } from './prisma.js';

export const auth = betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }), // store users & sessions with Prisma
    emailAndPassword: { enabled: true },                          
    baseURL: config.betterAuthUrl,                                
    secret: config.betterAuthSecret,                              
    trustedOrigins: [config.appUrl, 'http://localhost:3000'],     
});