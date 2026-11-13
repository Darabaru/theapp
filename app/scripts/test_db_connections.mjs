import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://zmahplgjxqdjohkpbjau.supabase.co';
const SUPABASE_KEY = 'sb_publishable_1zW6o6yPknnAGYrxGC-eTQ_5NRQQa7s';

const client = createClient(SUPABASE_URL, SUPABASE_KEY);

async function checkDatabase() {
  console.log('=== DARABARU SUPABASE DATABASE AUDIT ===');
  console.log('URL:', SUPABASE_URL);

  const results = {
    tables: {},
    rpcs: {},
    overall: 'checking'
  };

  // 1. Check Tables
  const tablesToCheck = [
    'programs',
    'claims',
    'kader_form_templates',
    'kader_form_submissions',
    'posyandu_units',
    'posyandu_kader_members',
    'registrations',
    'tasks',
    'audit_log',
    'privacy_notices',
    'service_areas'
  ];

  console.log('\n--- Checking Tables (SELECT) ---');
  for (const table of tablesToCheck) {
    try {
      const { data, error, count } = await client.from(table).select('*', { count: 'exact', head: false }).limit(3);
      if (error) {
        results.tables[table] = { status: 'ERROR', message: error.message, code: error.code };
        console.log(`❌ Table [${table}]: ERROR - ${error.message} (${error.code})`);
      } else {
        results.tables[table] = { status: 'OK', rowsReturned: data?.length || 0 };
        console.log(`✅ Table [${table}]: OK - ${data?.length || 0} sample rows fetched`);
      }
    } catch (err) {
      results.tables[table] = { status: 'EXCEPTION', message: err.message };
      console.log(`❌ Table [${table}]: EXCEPTION - ${err.message}`);
    }
  }

  // 2. Check Public RPCs
  const rpcsToCheck = [
    { name: 'active_service_areas', params: {} },
    { name: 'active_privacy_notice', params: {} },
    { name: 'my_roles', params: {} },
    { name: 'list_registrations', params: {} },
    { name: 'list_kader_tasks', params: {} },
    { name: 'get_my_posyandu_unit', params: {} }
  ];

  console.log('\n--- Checking Public / Auth RPCs ---');
  for (const rpcItem of rpcsToCheck) {
    try {
      const { data, error } = await client.rpc(rpcItem.name, rpcItem.params);
      if (error) {
        results.rpcs[rpcItem.name] = { status: 'ERROR_OR_AUTH_REQUIRED', message: error.message };
        console.log(`⚠️ RPC [${rpcItem.name}]: ${error.message}`);
      } else {
        results.rpcs[rpcItem.name] = { status: 'OK', returned: Array.isArray(data) ? `${data.length} items` : typeof data };
        console.log(`✅ RPC [${rpcItem.name}]: OK - ${Array.isArray(data) ? `${data.length} items` : JSON.stringify(data)}`);
      }
    } catch (err) {
      results.rpcs[rpcItem.name] = { status: 'EXCEPTION', message: err.message };
      console.log(`❌ RPC [${rpcItem.name}]: EXCEPTION - ${err.message}`);
    }
  }

  console.log('\n=== AUDIT COMPLETE ===');
}

checkDatabase();
