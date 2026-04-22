exports.up = function(knex) {
  return knex.schema.createTable('message_reactions', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('message_id').references('id').inTable('messages').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('emoji').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Composite unique index - one user can only react once with the same emoji
    table.unique(['message_id', 'user_id', 'emoji']);
    
    // Indexes
    table.index(['message_id']);
    table.index(['user_id']);
    table.index(['emoji']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('message_reactions');
};
