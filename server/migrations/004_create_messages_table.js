exports.up = function(knex) {
  return knex.schema.createTable('messages', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('chat_id').references('id').inTable('chats').onDelete('CASCADE');
    table.uuid('sender_id').references('id').inTable('users').onDelete('CASCADE');
    table.text('content');
    table.enum('type', ['text', 'image', 'file', 'voice', 'video']).defaultTo('text');
    table.string('file_url');
    table.string('file_name');
    table.integer('file_size');
    table.string('mime_type');
    table.uuid('reply_to_id').references('id').inTable('messages').onDelete('SET NULL');
    table.boolean('is_edited').defaultTo(false);
    table.timestamp('edited_at');
    table.boolean('is_deleted').defaultTo(false);
    table.timestamp('deleted_at');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['chat_id']);
    table.index(['sender_id']);
    table.index(['created_at']);
    table.index(['reply_to_id']);
    table.index(['type']);
    
    // Full-text search index
    table.index('content', { type: 'fulltext' });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('messages');
};
