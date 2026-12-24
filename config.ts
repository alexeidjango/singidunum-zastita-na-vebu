export type Settings = {
    port: number,
    origin: string,
    jwtSecret: string,
};

const getConfigVariable = (name: string): string => {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`Missing environment variable ${name}`);
    }
    return value;
}

export const  readConfig = (): Settings => {
    const port = Number(getConfigVariable('PORT'));
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("Port must be a positive integer from 1 to 65535.");
    }
    const origin = getConfigVariable('ORIGIN');
    if (!URL.canParse(origin) || new URL(origin).origin !== origin) {
        throw new Error("Origin must be a valid URL without trailing slash.");
    }

    const jwtSecret = getConfigVariable('JWT_SECRET');
    if (jwtSecret.length < 32) {
        throw new Error("JWT_SECRET must be at least 32 characters long.");
    }
    return {port, origin, jwtSecret};
}