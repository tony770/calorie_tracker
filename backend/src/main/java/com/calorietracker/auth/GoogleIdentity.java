package com.calorietracker.auth;

/**
 * Who Google says signed in. {@code subject} is Google's stable account id ("sub");
 * email and name can change between sign-ins.
 */
record GoogleIdentity(String subject, String email, String name) {}
