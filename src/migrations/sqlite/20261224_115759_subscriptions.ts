import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`subscription_payments\` (
  	\`id\` text(36) PRIMARY KEY NOT NULL,
  	\`landlord_id\` text(36) NOT NULL,
  	\`plan\` text NOT NULL,
  	\`amount\` numeric NOT NULL,
  	\`ref\` text NOT NULL,
  	\`decision\` text DEFAULT 'Pending',
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`landlord_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`subscription_payments_landlord_idx\` ON \`subscription_payments\` (\`landlord_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`subscription_payments_ref_idx\` ON \`subscription_payments\` (\`ref\`);`)
  await db.run(sql`CREATE INDEX \`subscription_payments_decision_idx\` ON \`subscription_payments\` (\`decision\`);`)
  await db.run(sql`CREATE INDEX \`subscription_payments_updated_at_idx\` ON \`subscription_payments\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`subscription_payments_created_at_idx\` ON \`subscription_payments\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`subscription_payments_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` text(36) NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` text(36),
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`subscription_payments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`subscription_payments_rels_order_idx\` ON \`subscription_payments_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`subscription_payments_rels_parent_idx\` ON \`subscription_payments_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`subscription_payments_rels_path_idx\` ON \`subscription_payments_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`subscription_payments_rels_users_id_idx\` ON \`subscription_payments_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE TABLE \`_subscription_payments_v\` (
  	\`id\` text(36) PRIMARY KEY NOT NULL,
  	\`parent_id\` text(36),
  	\`version_landlord_id\` text(36) NOT NULL,
  	\`version_plan\` text NOT NULL,
  	\`version_amount\` numeric NOT NULL,
  	\`version_ref\` text NOT NULL,
  	\`version_decision\` text DEFAULT 'Pending',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`subscription_payments\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_landlord_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_parent_idx\` ON \`_subscription_payments_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_version_version_landlord_idx\` ON \`_subscription_payments_v\` (\`version_landlord_id\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_version_version_ref_idx\` ON \`_subscription_payments_v\` (\`version_ref\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_version_version_decision_idx\` ON \`_subscription_payments_v\` (\`version_decision\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_version_version_updated_at_idx\` ON \`_subscription_payments_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_version_version_created_at_idx\` ON \`_subscription_payments_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_created_at_idx\` ON \`_subscription_payments_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_updated_at_idx\` ON \`_subscription_payments_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_subscription_payments_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` text(36) NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` text(36),
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_subscription_payments_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_rels_order_idx\` ON \`_subscription_payments_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_rels_parent_idx\` ON \`_subscription_payments_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_rels_path_idx\` ON \`_subscription_payments_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_subscription_payments_v_rels_users_id_idx\` ON \`_subscription_payments_v_rels\` (\`users_id\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`subscription_payments_id\` text(36) REFERENCES subscription_payments(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_subscription_payments_id_idx\` ON \`payload_locked_documents_rels\` (\`subscription_payments_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`subscription_payments\`;`)
  await db.run(sql`DROP TABLE \`subscription_payments_rels\`;`)
  await db.run(sql`DROP TABLE \`_subscription_payments_v\`;`)
  await db.run(sql`DROP TABLE \`_subscription_payments_v_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` text(36) NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` text(36),
  	\`properties_id\` text(36),
  	\`rental_events_id\` text(36),
  	\`caretaker_requests_id\` text(36),
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`properties_id\`) REFERENCES \`properties\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`rental_events_id\`) REFERENCES \`rental_events\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`caretaker_requests_id\`) REFERENCES \`caretaker_requests\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "properties_id", "rental_events_id", "caretaker_requests_id") SELECT "id", "order", "parent_id", "path", "users_id", "properties_id", "rental_events_id", "caretaker_requests_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_properties_id_idx\` ON \`payload_locked_documents_rels\` (\`properties_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_rental_events_id_idx\` ON \`payload_locked_documents_rels\` (\`rental_events_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_caretaker_requests_id_idx\` ON \`payload_locked_documents_rels\` (\`caretaker_requests_id\`);`)
}
