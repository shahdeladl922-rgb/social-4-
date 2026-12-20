import { compare , hash } from "bcrypt"


export const Hash = (plainText:string, SALT_ROUNDS:number = 12) => {
    return hash(plainText, SALT_ROUNDS)
}
export const Compare =  (plainText:string, cipherText:string) => {
    return compare(plainText, cipherText)
}