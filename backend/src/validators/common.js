import { body, param } from 'express-validator';

export const idParam = (name = 'id') => param(name).isMongoId().withMessage(`Invalid ${name}`);

export const passwordRule = (field = 'password') =>
  body(field)
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8-128 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number');

export const confirmPasswordRule = (field = 'confirmPassword', against = 'password') =>
  body(field).custom((value, { req }) => {
    if (value !== req.body[against]) throw new Error('Passwords do not match');
    return true;
  });

export const emailRule = (field = 'email') =>
  body(field).trim().toLowerCase().isEmail().withMessage('Enter a valid email address').isLength({ max: 254 });

export const nameRule = (field = 'name', label = 'Name') =>
  body(field).trim().notEmpty().withMessage(`${label} is required`).isLength({ max: 100 }).withMessage(`${label} is too long`);
