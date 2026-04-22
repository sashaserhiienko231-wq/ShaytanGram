exports.up = function(knex) {
  return knex.schema.createTable('files', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('uploaded_by').references('id').inTable('users').onDelete('CASCADE');
    table.string('original_name').notNullable();
    table.string('file_name').notNullable();
    table.string('file_path').notNullable();
    table.string('file_url').notNullable();
    table.string('mime_type').notNullable();
    table.integer('file_size').notNullable();
    table.string('file_hash').notNullable();
    table.string('thumbnail_url');
    table.boolean('is_public').defaultTo(false);
    table.timestamp('expires_at');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['uploaded_by']);
    table.index(['mime_type']);
    table.index(['file_hash']);
    table.index(['created_at']);
    table.index(['expires_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('files');
};
