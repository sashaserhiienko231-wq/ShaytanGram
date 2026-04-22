exports.up = function(knex) {
  return knex.schema.createTable('chat_participants', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('chat_id').references('id').inTable('chats').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.enum('role', ['admin', 'moderator', 'member']).defaultTo('member');
    table.timestamp('joined_at').defaultTo(knex.fn.now());
    table.timestamp('last_read_at');
    table.boolean('is_muted').defaultTo(false);
    table.boolean('is_banned').defaultTo(false);
    table.timestamps(true, true);
    
    // Composite unique index
    table.unique(['chat_id', 'user_id']);
    
    // Indexes
    table.index(['chat_id']);
    table.index(['user_id']);
    table.index(['role']);
    table.index(['joined_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('chat_participants');
};
