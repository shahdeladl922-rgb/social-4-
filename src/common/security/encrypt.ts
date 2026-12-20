import crypto from "node:crypto";
import { ENCRYPTION_KEY_UN } from "../../config/config.service";


const ENCRYPTION_KEY = Buffer.from(ENCRYPTION_KEY_UN!,"hex");
const IV_LENGTH = 16;


export function Encrypt(plainText:string):string {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(plainText, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
}


export function Decrypt(text:string) :string {
    const [ivHex, encryptedText] = text.split(':');
    const iv = Buffer.from(ivHex as string, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText as string, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}