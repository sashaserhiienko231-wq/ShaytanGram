exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('username').unique().notNullable();
    table.string('email').unique().notNullable();
    table.string('password_hash').notNullable();
    table.string('display_name');
    table.string('avatar_url');
    table.text('bio');
    table.string('phone');
    table.boolean('is_verified').defaultTo(false);
    table.boolean('is_active').defaultTo(true);
    table.timestamp('last_seen');
    table.enum('online_status', ['online', 'offline', 'away']).defaultTo('offline');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['email']);
    table.index(['username']);
    table.index(['online_status']);
    table.index(['last_seen']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('users');
};
