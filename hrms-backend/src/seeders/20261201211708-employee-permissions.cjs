'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const employeeRoleId =
      "cf74ac99-5fe7-4afa-bd15-df9de8f301e2";

    const routeIds = [
      "82e6e6e3-d763-4da6-a305-dcd2c5bb7909", // Employee Dashboard
      "0a8ee2b1-4534-4fd8-a99d-e63116b3a257", // Employee group
      "2ee0fb3e-41e4-4da3-97a5-6a8b5b3ece1b", // Personal Details
      "f9ed0f73-4392-4de2-9e6b-d67dc2a8b6e9", // Holidays
    ];

    await queryInterface.bulkInsert(
      "permissions",
      routeIds.map((routeId) => ({
        roleId: employeeRoleId,
        routeId,
        canRead: true,
        canCreate: false,
        canUpdate: false,
        canDelete: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    );
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete("permissions", {
      roleId: "cf74ac99-5fe7-4afa-bd15-df9de8f301e2",
      routeId: {
        [Sequelize.Op.in]: [
          "82e6e6e3-d763-4da6-a305-dcd2c5bb7909",
          "0a8ee2b1-4534-4fd8-a99d-e63116b3a257",
          "2ee0fb3e-41e4-4da3-97a5-6a8b5b3ece1b",
          "f9ed0f73-4392-4de2-9e6b-d67dc2a8b6e9",
        ],
      },
    });
  }
};
