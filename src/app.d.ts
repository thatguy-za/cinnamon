declare global {
	namespace App {
		interface Locals {
			user: {
				id: number;
				name: string;
				username: string;
				role: 'admin' | 'member';
			} | null;
		}
	}
}

export {};
