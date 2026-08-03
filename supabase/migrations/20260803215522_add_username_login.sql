START TRANSACTION;
ALTER TABLE "Users" ALTER COLUMN "Email" DROP NOT NULL;

ALTER TABLE "Users" ADD "Username" character varying(100);

CREATE UNIQUE INDEX "IX_Users_Username" ON "Users" ("Username");

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20260803215522_AddUsernameLogin', '10.0.10');

COMMIT;

