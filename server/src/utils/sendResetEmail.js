// Sends the "reset your password" link to the user.
//
// FOR NOW there is no email service (a new library needs the group's OK), so the
// link is printed in the server terminal instead. That's enough to test and demo.
// To send real emails later, change ONLY the inside of this function
// (for example with nodemailer). Nothing else in the project needs to change.
export async function sendResetEmail(email, link) {
  console.log(`\n[Password reset] for ${email}:\n${link}\n(works once, for 30 minutes)\n`);
}
