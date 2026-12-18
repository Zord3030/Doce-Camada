BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.utilizadores)
       OR EXISTS (SELECT 1 FROM public.componentes) THEN
        RAISE EXCEPTION 'Já existem contas ou componentes. Usa uma base de demonstração vazia.';
    END IF;
END;
$$;

INSERT INTO public.componentes (nome, categoria, preco) VALUES
    ('Baunilha', 'massa', 2.50),
    ('Chocolate', 'massa', 3.00),
    ('Red Velvet', 'massa', 3.50),
    ('Limão', 'massa', 2.80),
    ('Cenoura', 'massa', 3.00),
    ('Coco', 'massa', 3.00),
    ('Morango', 'recheio', 2.00),
    ('Chocolate', 'recheio', 2.50),
    ('Frutos vermelhos', 'recheio', 3.00),
    ('Limão', 'recheio', 2.00),
    ('Pistácio', 'recheio', 3.50),
    ('Caramelo', 'recheio', 2.50),
    ('Chantili', 'cobertura', 4.00),
    ('Ovos Moles', 'cobertura', 4.50),
    ('Creme de queijo', 'cobertura', 4.50),
    ('Ganache', 'cobertura', 5.00),
    ('Chocolate branco', 'cobertura', 5.00),
    ('Vela', 'decoracao', 0.50),
    ('Flores', 'decoracao', 0.50),
    ('Granulado', 'decoracao', 0.70),
    ('Macarons', 'decoracao', 2.00);

INSERT INTO public.utilizadores (nome, email, password_hash, tipo_perfil) VALUES
    ('Cliente Demo', 'cliente@doce.test', 'demo1234', 'cliente'),
    ('Administrador Demo', 'admin@doce.test', 'demo1234', 'admin');

COMMIT;
