-- =============================================================================
-- Restauración nocturna de la demo con pg_cron (tareas programadas de Postgres).
-- Ejecutar una vez, después de schema.sql y de guardar el punto de restauración
-- desde el panel. Hora en UTC: 04:00 UTC = 05:00 en España en invierno.
-- =============================================================================

create extension if not exists pg_cron;

select cron.schedule('restaurar-demo', '0 4 * * *', 'select public.reset_demo()');

-- Para comprobarlo:    select * from cron.job;
-- Últimas ejecuciones: select * from cron.job_run_details order by start_time desc limit 5;
