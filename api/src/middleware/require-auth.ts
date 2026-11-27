import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import { auth } from '../lib/auth.js';
// The "bouncer": only lets the request through if the user is logged in.
// Same job as [Authorize] in ASP.NET or a guard in NestJS.

export async function requireAuth(req: Request, res: Response, next: NextFunction) 
{
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) {
        res.status(401).json({ error: 'Please log in first' });
        return;
    }
        req.user = session.user; // now every route after this knows WHO is calling
        next();
}