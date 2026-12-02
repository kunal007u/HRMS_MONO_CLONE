'use strict';
const bcrypt = require("bcrypt");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const hashedPassword = await bcrypt.hash("Test@123", 12);

    await queryInterface.bulkInsert("employees", [
      {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane.doe@example.com",
        password: hashedPassword,
        roleId: "cf74ac99-5fe7-4afa-bd15-df9de8f301e2",
        pancardNo: "TESTPAN002",
        aadharNo: "000000000001",
        gender: "female",
        dateOfJoining: "2026-12-01",
        phoneNumber: "0000000001",
        employee_code: "TEST002",
        isActive: true,
        sessionId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  async down (queryInterface, Sequelize) {
   await queryInterface.bulkDelete("employees",{
    email: "jane.doe@example.com",
    employee_code: "TEST002"
   })
  }
};
