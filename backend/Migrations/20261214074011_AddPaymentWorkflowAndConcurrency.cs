using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ars.Api.Migrations
{
    public partial class AddPaymentWorkflowAndConcurrency : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Res_Status",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                schema: "dbo",
                table: "SeatInventory",
                type: "rowversion",
                rowVersion: true,
                nullable: false,
                defaultValue: new byte[0]);

            migrationBuilder.AddColumn<DateTime>(
                name: "HoldExpiresAtUtc",
                schema: "dbo",
                table: "Reservation",
                type: "datetime2(0)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProcessedByUserId",
                schema: "dbo",
                table: "Reservation",
                type: "varchar(30)",
                unicode: false,
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TicketNumber",
                schema: "dbo",
                table: "Reservation",
                type: "varchar(25)",
                unicode: false,
                maxLength: 25,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CardBrand",
                schema: "dbo",
                table: "Payment",
                type: "varchar(20)",
                unicode: false,
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CardExpiry",
                schema: "dbo",
                table: "Payment",
                type: "varchar(7)",
                unicode: false,
                maxLength: 7,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FailureReason",
                schema: "dbo",
                table: "Payment",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "GatewayTransactionId",
                schema: "dbo",
                table: "Payment",
                type: "varchar(64)",
                unicode: false,
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "IdempotencyKey",
                schema: "dbo",
                table: "Payment",
                type: "varchar(64)",
                unicode: false,
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ParentPaymentId",
                schema: "dbo",
                table: "Payment",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProcessedByUserId",
                schema: "dbo",
                table: "Payment",
                type: "varchar(30)",
                unicode: false,
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                schema: "dbo",
                table: "Payment",
                type: "varchar(20)",
                unicode: false,
                maxLength: 20,
                nullable: false,
                defaultValue: "Succeeded");

            migrationBuilder.CreateIndex(
                name: "IX_Reservation_ProcessedByUserId",
                schema: "dbo",
                table: "Reservation",
                column: "ProcessedByUserId");

            migrationBuilder.CreateIndex(
                name: "UQ_Res_Ticket",
                schema: "dbo",
                table: "Reservation",
                column: "TicketNumber",
                unique: true,
                filter: "[TicketNumber] IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Res_Status",
                schema: "dbo",
                table: "Reservation",
                sql: "Status IN ('Blocked','Confirmed','Cancelled','Expired')");

            migrationBuilder.CreateIndex(
                name: "IX_Payment_ParentPaymentId",
                schema: "dbo",
                table: "Payment",
                column: "ParentPaymentId");

            migrationBuilder.CreateIndex(
                name: "IX_Payment_ProcessedByUserId",
                schema: "dbo",
                table: "Payment",
                column: "ProcessedByUserId");

            migrationBuilder.CreateIndex(
                name: "UQ_Pay_Idempotency",
                schema: "dbo",
                table: "Payment",
                column: "IdempotencyKey",
                unique: true,
                filter: "[IdempotencyKey] IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Pay_Status",
                schema: "dbo",
                table: "Payment",
                sql: "Status IN ('Pending','Succeeded','Failed','Refunded','PartiallyRefunded')");

            migrationBuilder.AddForeignKey(
                name: "FK_Pay_Parent",
                schema: "dbo",
                table: "Payment",
                column: "ParentPaymentId",
                principalSchema: "dbo",
                principalTable: "Payment",
                principalColumn: "PaymentId");

            migrationBuilder.AddForeignKey(
                name: "FK_Pay_ProcessedBy",
                schema: "dbo",
                table: "Payment",
                column: "ProcessedByUserId",
                principalSchema: "dbo",
                principalTable: "UserAccount",
                principalColumn: "UserId");

            migrationBuilder.AddForeignKey(
                name: "FK_Res_ProcessedBy",
                schema: "dbo",
                table: "Reservation",
                column: "ProcessedByUserId",
                principalSchema: "dbo",
                principalTable: "UserAccount",
                principalColumn: "UserId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.Sql(
                @"UPDATE dbo.Reservation
                  SET TicketNumber = '176-' + RIGHT('0000000000' + CAST(ReservationId * 100003 + 7000000000 AS VARCHAR(20)), 10)
                  WHERE Status = 'Confirmed' AND TicketNumber IS NULL;

                  UPDATE dbo.Reservation
                  SET HoldExpiresAtUtc = CAST(DATEADD(DAY, 1, ConfirmByDate) AS DATETIME2(0))
                  WHERE Status = 'Blocked' AND ConfirmByDate IS NOT NULL AND HoldExpiresAtUtc IS NULL;

                  UPDATE dbo.Customer
                  SET PreferredCardNumber = CASE
                      WHEN LEN(PreferredCardNumber) >= 4 THEN '**** **** **** ' + RIGHT(PreferredCardNumber, 4)
                      ELSE ''
                  END
                  WHERE PreferredCardNumber IS NOT NULL AND PreferredCardNumber NOT LIKE '*%';");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Pay_Parent",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropForeignKey(
                name: "FK_Pay_ProcessedBy",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropForeignKey(
                name: "FK_Res_ProcessedBy",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropIndex(
                name: "IX_Reservation_ProcessedByUserId",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropIndex(
                name: "UQ_Res_Ticket",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Res_Status",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropIndex(
                name: "IX_Payment_ParentPaymentId",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropIndex(
                name: "IX_Payment_ProcessedByUserId",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropIndex(
                name: "UQ_Pay_Idempotency",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Pay_Status",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                schema: "dbo",
                table: "SeatInventory");

            migrationBuilder.DropColumn(
                name: "HoldExpiresAtUtc",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropColumn(
                name: "ProcessedByUserId",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropColumn(
                name: "TicketNumber",
                schema: "dbo",
                table: "Reservation");

            migrationBuilder.DropColumn(
                name: "CardBrand",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "CardExpiry",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "FailureReason",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "GatewayTransactionId",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "IdempotencyKey",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "ParentPaymentId",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "ProcessedByUserId",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.DropColumn(
                name: "Status",
                schema: "dbo",
                table: "Payment");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Res_Status",
                schema: "dbo",
                table: "Reservation",
                sql: "Status IN ('Blocked','Confirmed','Cancelled')");
        }
    }
}
