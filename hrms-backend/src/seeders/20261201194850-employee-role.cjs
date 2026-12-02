'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert("roles", [
      {
        id: "cf74ac99-5fe7-4afa-bd15-df9de8f301e2",
        name: "EMPLOYEE",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      },
      {
        id: "983daae6-e45b-4cb7-bf43-a92f3df24ad9",
        name: "HR",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      },
    ]);
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete("roles",{
        id: {
          [Sequelize.Op.in]:[
            "cf74ac99-5fe7-4afa-bd15-df9de8f301e2",
            "983daae6-e45b-4cb7-bf43-a92f3df24ad9"
          ]
        }
    })
  }
};
