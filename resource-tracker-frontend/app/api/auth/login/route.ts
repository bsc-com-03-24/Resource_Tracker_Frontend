import { NextResponse } from 'next/server';

const USERS = [
    { username: 'teamlead', password: 'demo123', user: { id: 1, name: 'Test Team Lead', role: 'team_lead' } },
    { username: 'linemanager', password: 'demo123', user: { id: 2, name: 'Test Line Manager', role: 'line_manager' } },
    { username: 'deptmanager', password: 'demo123', user: { id: 3, name: 'Test Department Manager', role: 'department_manager' } },
    { username: 'director', password: 'demo123', user: { id: 4, name: 'Test Managing Director', role: 'managing_director' } },
];

export async function POST(req: Request) {
    const body = await req.json().catch(() => null);
    const match = USERS.find(
        (u) => u.username === body?.username && u.password === body?.password
    );

    if (!match) {
        return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }
    return NextResponse.json({ user: match.user });
}