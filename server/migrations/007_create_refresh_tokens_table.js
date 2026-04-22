exports.up = function(knex) {
  return knex.schema.createTable('refresh_tokens', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('token_hash').notNullable().unique();
    table.string('device_info');
    table.string('ip_address');
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('revoked_at');
    table.boolean('is_active').defaultTo(true);
    
    // Indexes
    table.index(['user_id']);
    table.index(['token_hash']);
    table.index(['expires_at']);
    table.index(['is_active']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('refresh_tokens');
};
