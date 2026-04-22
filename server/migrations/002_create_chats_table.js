exports.up = function(knex) {
  return knex.schema.createTable('chats', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name');
    table.enum('type', ['direct', 'group', 'channel']).notNullable();
    table.text('description');
    table.string('avatar_url');
    table.uuid('created_by').references('id').inTable('users').onDelete('CASCADE');
    table.boolean('is_private').defaultTo(false);
    table.boolean('is_encrypted').defaultTo(true);
    table.uuid('last_message_id');
    table.timestamp('last_message_at');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['type']);
    table.index(['created_by']);
    table.index(['is_private']);
    table.index(['last_message_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('chats');
};
