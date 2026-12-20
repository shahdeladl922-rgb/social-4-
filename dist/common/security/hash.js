"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Compare = exports.Hash = void 0;
const bcrypt_1 = require("bcrypt");
const Hash = (plainText, SALT_ROUNDS = 12) => {
    return (0, bcrypt_1.hash)(plainText, SALT_ROUNDS);
};
exports.Hash = Hash;
const Compare = (plainText, cipherText) => {
    return (0, bcrypt_1.compare)(plainText, cipherText);
};
exports.Compare = Compare;
