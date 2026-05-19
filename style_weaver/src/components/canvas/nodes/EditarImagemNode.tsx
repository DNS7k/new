import React, { useCallback, useState } from 'react';
import { Position } from '@xyflow/react';
import NodeShell from '../NodeShell';
import PortHandle from '../controls/PortHandle';
import GenerateButton from '../controls/GenerateButton';
import ImageLightbox from '../ImageLightbox';
import { useCanvasStore, emptyObj } from '@/store/useCanvasStore';
import { editImage, buildAvatarDesc, envToPreset } from '@/services/canvasAI';
import { toast } from 'sonner';

const actions = [
  { icon: '👗', label: 'Trocar Roupa', desc: 'Usa a roupa da foto de referência' },
  { icon: '🌅', label: 'Trocar Cenário', desc: 'Muda o fundo mantendo modelo e roupa' },
  { icon: '👤', label: 'Trocar Influencer', desc: 'Muda a modelo mantendo a roupa' },
  { icon: '🤸', label: 'Trocar Pose', desc: 'Muda a pose mantendo fidelidade total' },
];

const defaultPrompts: Record<string, string> = {
  'Trocar Roupa': 'Mantenha a MESMA modelo (rosto, corpo, pele, cabelo idênticos). Troque a roupa pela peça mostrada na foto de referência. Mantenha pose e cenário.',
  'Trocar Cenário': 'Mantenha a MESMA modelo e MESMA roupa. Troque apenas o cenário/fundo. A modelo e roupa devem ser pixel-perfect idênticas.',
  'Trocar Influencer': 'Troque a modelo. Mantenha a MESMA roupa e MESMA pose/cenário. A roupa deve ter cor, textura e caimento idênticos.',
  'Trocar Pose': 'Mantenha a MESMA modelo (rosto, cabelo, pele idênticos) e MESMA roupa. Troque apenas a pose para algo natural e dinâmico de fashion editorial.',
};

const batchPoses = [
  { label: 'Frontal parada', prompt: 'standing straight facing the camera, hands at sides, neutral confident expression' },
  { label: 'Mão no quadril', prompt: 'hand on hip, slight hip tilt, confident editorial pose' },
  { label: 'Caminhando', prompt: 'walking toward camera with confident stride, mid-step, natural movement' },
  { label: 'Sentada', prompt: 'sitting gracefully on a stool or chair, legs crossed, relaxed elegant pose' },
  { label: 'De costas olhando', prompt: 'back turned to camera, looking over shoulder with a subtle smile' },
  { label: '3/4 lateral', prompt: 'body angled 3/4 to camera, slight head turn, classic fashion pose' },
  { label: 'Encostada na parede', prompt: 'leaning casually against a wall, relaxed urban pose' },
  { label: 'Mãos no cabelo', prompt: 'hands touching hair, candid natural gesture, wind-blown feel' },
  { label: 'Agachada', prompt: 'crouching down, knees bent, looking up at camera, dynamic angle' },
  { label: 'Perfil completo', prompt: 'full side profile, showing garment silhouette from the side' },
  { label: 'Segurando bolsa', prompt: 'holding a bag or accessory, one arm extended, editorial shopping pose' },
  { label: 'Close-up busto', prompt: 'close-up from waist up, detailed view of the garment top and face' },
];

const EditarImagemNode = ({ id }: { id: string }) => {
  const setNodeData = useCanvasStore((s) => s.setNodeData);
  const deductCredits = useCanvasStore((s) => s.deductCredits);
  const addGeneratedImage = useCanvasStore((s) => s.addGeneratedImage);
  const data = useCanvasStore((s) => s.nodeData[id] ?? emptyObj);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState('');
  const [showBatch, setShowBatch] = useState(false);

  const loading = data.loading as boolean || false;
  const selectedAction = data.selectedAction as string || '';
  const editedUrls = (data.editedUrls as string[]) || [];
  const extraDetails = data.extraDetails as string || '';
  const references = (data.references as string[]) || [];
  const activeSourceIdx = (data.activeSourceIdx as number) ?? -1;
  const selectedPoses = (data.selectedPoses as string[]) || [];
  const customPoses = (data.customPoses as Array<{ label: string; prompt: string }>) || [];
  const newCustomPose = (data.newCustomPose as string) || '';
  const batchProgress = (data.batchProgress as string) || '';
  const credits = useCanvasStore((s) => s.credits);

  const gerarData = useCanvasStore.getState().getNodeData('gerar-imagem');
  const originalUrl = gerarData.resultUrl as string | undefined;
  const hasImage = !!originalUrl || editedUrls.length > 0;

  // The actual source image for editing: either an edited result or the original
  const sourceImageUrl = activeSourceIdx >= 0 && editedUrls[activeSourceIdx]
    ? editedUrls[activeSourceIdx]
    : originalUrl;

  // The selected image to send to video node
  const selectedForVideo = (data.selectedForVideo as number) ?? -1;
  const videoImageUrl = selectedForVideo >= 0 && editedUrls[selectedForVideo]
    ? editedUrls[selectedForVideo]
    : editedUrls[0] || originalUrl;

  // Store the video image URL so GerarVideoNode can read it
  React.useEffect(() => {
    setNodeData(id, 'outputUrl', videoImageUrl || '');
  }, [videoImageUrl, id, setNodeData]);

  const handleAddReference = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        setNodeData(id, 'references', [...(useCanvasStore.getState().nodeData[id]?.references || []), dataUrl]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  }, [id, setNodeData]);

  const removeReference = (idx: number) => {
    const next = references.filter((_, i) => i !== idx);
    setNodeData(id, 'references', next);
  };

  const openLightbox = (src: string) => {
    setLightboxSrc(src);
    setLightboxOpen(true);
  };

  const handleSelectAction = (action: string) => {
    setNodeData(id, 'selectedAction', action);
    if (!extraDetails || Object.values(defaultPrompts).includes(extraDetails)) {
      setNodeData(id, 'extraDetails', defaultPrompts[action] || '');
    }
  };

  // Use an edited result as new source for chaining
  const useAsSource = (idx: number) => {
    setNodeData(id, 'activeSourceIdx', idx);
    toast.info('Imagem selecionada como nova fonte para edição');
  };

  // Select an image to send to video
  const selectForVideo = (idx: number) => {
    setNodeData(id, 'selectedForVideo', idx);
    toast.success('Imagem selecionada para vídeo 🎬');
  };

  const handleEdit = async () => {
    if (!sourceImageUrl) {
      toast.error('Gere uma imagem primeiro');
      return;
    }
    if (!selectedAction) {
      toast.error('Selecione uma ação de edição');
      return;
    }

    setNodeData(id, 'loading', true);

    try {
      const produtoData = useCanvasStore.getState().getNodeData('produto');
      const avatarData = useCanvasStore.getState().getNodeData('avatar');
      const ambienteData = useCanvasStore.getState().getNodeData('ambiente');
      const metadata = produtoData.metadata;

      if (!metadata) {
        toast.error('Produto não analisado');
        setNodeData(id, 'loading', false);
        return;
      }

      let imageBase64 = '';
      if (sourceImageUrl.startsWith('data:')) {
        imageBase64 = sourceImageUrl.split(',')[1];
      }

      const environment = (ambienteData.environment as string) || 'studio';
      const allRefBase64 = references.filter(r => r.startsWith('data:')).map(r => r.split(',')[1]);

      const calls = allRefBase64.length > 0
        ? allRefBase64.map((refB64) =>
            editImage({
              action: selectedAction,
              imageBase64,
              metadata,
              avatarDesc: buildAvatarDesc(avatarData),
              backgroundPreset: envToPreset(environment),
              referenceBase64List: [refB64],
              extraDetails,
            })
          )
        : [
            editImage({
              action: selectedAction,
              imageBase64,
              metadata,
              avatarDesc: buildAvatarDesc(avatarData),
              backgroundPreset: envToPreset(environment),
              referenceBase64List: [],
              extraDetails,
            }),
          ];

      const results = await Promise.all(calls);
      deductCredits(results.length * 5);

      const newUrls = results.map(r => r.image_url).filter(Boolean) as string[];
      // Append to existing results (chain editing)
      const allUrls = [...editedUrls, ...newUrls];
      setNodeData(id, 'editedUrls', allUrls);

      newUrls.forEach((url) => {
        addGeneratedImage({
          id: Math.random().toString(36).substring(2, 10),
          url,
          productName: `${produtoData.productName || metadata.type} (editada)`,
          type: 'image',
          createdAt: new Date().toISOString(),
        });
      });

      toast.success(`${newUrls.length} imagem(ns) editada(s)! ✏️`);
    } catch (err) {
      toast.error(`Erro: ${err instanceof Error ? err.message : 'Falha na edição'}`);
    } finally {
      setNodeData(id, 'loading', false);
    }
  };

  const togglePose = (label: string) => {
    const next = selectedPoses.includes(label)
      ? selectedPoses.filter((p: string) => p !== label)
      : [...selectedPoses, label];
    setNodeData(id, 'selectedPoses', next);
  };

  const handleBatchPoses = async () => {
    if (!sourceImageUrl) {
      toast.error('Gere uma imagem primeiro');
      return;
    }
    if (selectedPoses.length === 0) {
      toast.error('Selecione pelo menos uma pose');
      return;
    }

    const totalCost = selectedPoses.length * 5;
    if (credits < totalCost) {
      toast.error(`Créditos insuficientes. Necessário: ${totalCost}, disponível: ${credits}`);
      return;
    }

    setNodeData(id, 'loading', true);

    const produtoData = useCanvasStore.getState().getNodeData('produto');
    const avatarData = useCanvasStore.getState().getNodeData('avatar');
    const ambienteData = useCanvasStore.getState().getNodeData('ambiente');
    const metadata = produtoData.metadata;

    if (!metadata) {
      toast.error('Produto não analisado');
      setNodeData(id, 'loading', false);
      return;
    }

    let imageBase64 = '';
    if (sourceImageUrl.startsWith('data:')) {
      imageBase64 = sourceImageUrl.split(',')[1];
    }

    const environment = (ambienteData.environment as string) || 'studio';
    const allPoses = [...batchPoses, ...customPoses];
    let completed = 0;

    for (const poseLabel of selectedPoses) {
      const pose = allPoses.find((p) => p.label === poseLabel);
      if (!pose) continue;

      setNodeData(id, 'batchProgress', `${completed + 1}/${selectedPoses.length}: ${poseLabel}`);

      try {
        const result = await editImage({
          action: 'Trocar Pose',
          imageBase64,
          metadata,
          avatarDesc: buildAvatarDesc(avatarData),
          backgroundPreset: envToPreset(environment),
          referenceBase64List: [],
          extraDetails: `Change ONLY the pose to: ${pose.prompt}. Keep the EXACT SAME model (face, hair, skin, body) and EXACT SAME garment (color, texture, fit). The model and clothing must be pixel-perfect identical to the source image.`,
        });

        deductCredits(5);

        if (result.image_url) {
          const currentUrls = (useCanvasStore.getState().nodeData[id]?.editedUrls as string[]) || [];
          setNodeData(id, 'editedUrls', [...currentUrls, result.image_url]);
          addGeneratedImage({
            id: Math.random().toString(36).substring(2, 10),
            url: result.image_url,
            productName: `${produtoData.productName || metadata.type} — ${poseLabel}`,
            type: 'image',
            createdAt: new Date().toISOString(),
          });
        }
        completed++;
      } catch (err) {
        toast.error(`Erro em "${poseLabel}": ${err instanceof Error ? err.message : 'Falha'}`);
      }
    }

    setNodeData(id, 'batchProgress', '');
    setNodeData(id, 'loading', false);
    toast.success(`${completed}/${selectedPoses.length} poses geradas com fidelidade! 🎯`);
  };

  return (
    <>
      <NodeShell
        icon="✏️"
        iconBg="#1a2a1a"
        title="Editar Imagem"
        width={230}
        headerRight={
          editedUrls.length > 0 ? (
            <span className="text-[9px] text-[var(--canvas-accent)]">{editedUrls.length} img</span>
          ) : undefined
        }
      >
        <PortHandle type="target" position={Position.Left} id="in" tooltip="Entrada: Imagem gerada" />
        <PortHandle type="source" position={Position.Right} id="out" tooltip="Saída → Gerar Vídeo" />

        {/* Source image — clickable to switch */}
        <p className="text-[9px] font-semibold text-[#aaa] mb-1">🖼️ Fonte atual</p>
        {sourceImageUrl && sourceImageUrl.startsWith('data:') ? (
          <div className="mb-2 group relative cursor-pointer" onClick={() => openLightbox(sourceImageUrl)}>
            <img src={sourceImageUrl} alt="Fonte" className="h-[55px] w-full rounded-lg object-cover border border-[var(--canvas-accent)]/30" />
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-[9px] font-bold text-white">🔍 Ver</span>
            </div>
            {activeSourceIdx >= 0 && (
              <span className="absolute top-1 left-1 rounded bg-[var(--canvas-accent)] px-1 text-[7px] font-bold text-black">Editada #{activeSourceIdx + 1}</span>
            )}
          </div>
        ) : hasImage ? (
          <div className="mb-2 flex items-center gap-1 text-[10px] text-green-400">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
            Imagem conectada
          </div>
        ) : (
          <p className="mb-2 text-[9px] text-yellow-500">⚠ Gere uma imagem primeiro</p>
        )}

        {/* Reset to original */}
        {activeSourceIdx >= 0 && originalUrl && (
          <button
            onClick={() => setNodeData(id, 'activeSourceIdx', -1)}
            className="mb-2 w-full rounded border border-[#3a3d4a] py-0.5 text-[9px] text-[#888] hover:text-[var(--canvas-accent)] transition-colors"
          >
            ↩ Voltar para original
          </button>
        )}

        {/* Reference images */}
        <p className="text-[10px] font-semibold text-[#aaa]">📌 Referências ({references.length})</p>
        <p className="text-[8px] text-[#666] mb-1">1 imagem será gerada para cada referência</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {references.map((ref, i) => (
            <div key={i} className="group relative h-10 w-10 overflow-hidden rounded border border-[#3a3d4a] cursor-pointer" onClick={() => openLightbox(ref)}>
              <img src={ref} alt={`ref-${i}`} className="h-full w-full object-cover" />
              <button
                onClick={(e) => { e.stopPropagation(); removeReference(i); }}
                className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
            </div>
          ))}
          <label className="flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-dashed border-[#3a3d4a] bg-[#23263a] text-sm text-[#555] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors">
            +
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleAddReference} />
          </label>
        </div>

        {/* Actions */}
        <div className="mt-2 space-y-0">
          {actions.map((a) => (
            <button
              key={a.label}
              onClick={() => handleSelectAction(a.label)}
              className={`flex w-full items-center gap-1.5 border-b border-[#1e2130] py-1.5 text-left transition-colors ${
                selectedAction === a.label ? 'text-[var(--canvas-accent)]' : 'text-[#888] hover:text-[var(--canvas-accent)]'
              }`}
            >
              <span className="text-xs">{a.icon}</span>
              <div>
                <span className="text-[10px]">{a.label}</span>
                {selectedAction === a.label && <p className="text-[8px] text-[#666]">{a.desc}</p>}
              </div>
            </button>
          ))}
        </div>

        {/* Extra details */}
        <div className="mt-2">
          <textarea
            value={extraDetails}
            onChange={(e) => setNodeData(id, 'extraDetails', e.target.value)}
            placeholder="Descreva detalhes extras ou edite o prompt sugerido..."
            className="w-full resize-none rounded-md border border-[#2a2d3a] bg-[#23263a] px-2 py-1.5 text-[10px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)] transition-colors"
            rows={3}
          />
        </div>

        {/* Results gallery with chain & video actions */}
        {editedUrls.length > 0 && !loading && (
          <div className="mt-2">
            <p className="text-[9px] font-semibold text-[#aaa] mb-1">Resultados ({editedUrls.length})</p>
            <div className="flex flex-wrap gap-1">
              {editedUrls.map((url, i) =>
                url.startsWith('data:') ? (
                  <div key={i} className="group relative">
                    <div
                      className={`h-14 w-14 overflow-hidden rounded border cursor-pointer ${
                        selectedForVideo === i ? 'border-[var(--canvas-accent)] ring-1 ring-[var(--canvas-accent)]' : 'border-[#2a2d3a]'
                      }`}
                      onClick={() => openLightbox(url)}
                    >
                      <img src={url} alt={`edit-${i}`} className="h-full w-full object-cover" />
                    </div>
                    {/* Action buttons on hover */}
                    <div className="absolute -bottom-1 left-0 right-0 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <button
                        onClick={() => useAsSource(i)}
                        className={`flex-1 rounded-sm py-0.5 text-[7px] font-bold transition-colors ${
                          activeSourceIdx === i
                            ? 'bg-[var(--canvas-accent)] text-black'
                            : 'bg-[#23263a] text-[#aaa] hover:bg-[var(--canvas-accent)] hover:text-black'
                        }`}
                        title="Usar como fonte para nova edição"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => selectForVideo(i)}
                        className={`flex-1 rounded-sm py-0.5 text-[7px] font-bold transition-colors ${
                          selectedForVideo === i
                            ? 'bg-[var(--canvas-accent)] text-black'
                            : 'bg-[#23263a] text-[#aaa] hover:bg-[var(--canvas-accent)] hover:text-black'
                        }`}
                        title="Enviar para vídeo"
                      >
                        🎬
                      </button>
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex h-14 w-14 items-center justify-center rounded bg-[#1a2a1a] text-[8px] text-green-400">✓</div>
                )
              )}
            </div>
            <p className="mt-1 text-[7px] text-[#555]">Passe o mouse: ✏️ = editar em cima · 🎬 = enviar para vídeo</p>
          </div>
        )}

        {/* Batch poses section */}
        <button
          onClick={() => setShowBatch(!showBatch)}
          className="mt-2 w-full rounded border border-[#3a3d4a] py-1 text-[9px] text-[#888] hover:text-[var(--canvas-accent)] hover:border-[var(--canvas-accent)] transition-colors"
        >
          {showBatch ? '▲ Fechar poses' : `📸 Gerar várias poses (${selectedPoses.length})`}
        </button>

        {showBatch && (
          <div className="mt-1 rounded border border-[#2a2d3a] bg-[#1a1d27] p-1.5">
            <p className="text-[7px] text-[#666] mb-1">🎯 Edita a imagem base mantendo fidelidade total da modelo e roupa</p>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[8px] font-bold text-[var(--canvas-accent)]">Selecione as poses:</p>
              <div className="flex gap-1">
                <button onClick={() => setNodeData(id, 'selectedPoses', batchPoses.map(p => p.label))} className="text-[7px] text-[#888] hover:text-[var(--canvas-accent)]">Todas</button>
                <span className="text-[7px] text-[#444]">|</span>
                <button onClick={() => setNodeData(id, 'selectedPoses', [])} className="text-[7px] text-[#888] hover:text-[var(--canvas-accent)]">Limpar</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-0.5 max-h-[140px] overflow-y-auto">
              {[...batchPoses, ...customPoses].map((pose) => (
                <button
                  key={pose.label}
                  onClick={() => togglePose(pose.label)}
                  className={`rounded px-1.5 py-1 text-left text-[8px] transition-colors ${
                    selectedPoses.includes(pose.label)
                      ? 'bg-[var(--canvas-accent)]/20 text-[var(--canvas-accent)] border border-[var(--canvas-accent)]/40'
                      : 'bg-[#23263a] text-[#888] border border-transparent hover:border-[#3a3d4a]'
                  }`}
                >
                  {selectedPoses.includes(pose.label) ? '✓ ' : ''}{pose.label}
                  {customPoses.some((c) => c.label === pose.label) && (
                    <span
                      onClick={(e) => { e.stopPropagation(); setNodeData(id, 'customPoses', customPoses.filter((c) => c.label !== pose.label)); setNodeData(id, 'selectedPoses', selectedPoses.filter((p) => p !== pose.label)); }}
                      className="ml-0.5 text-red-400 hover:text-red-300"
                    >×</span>
                  )}
                </button>
              ))}
            </div>
            {/* Custom pose input */}
            <div className="mt-1.5">
              <p className="text-[7px] text-[#666] mb-0.5">✍️ Adicionar pose personalizada:</p>
              <div className="flex gap-0.5">
                <input
                  value={newCustomPose}
                  onChange={(e) => setNodeData(id, 'newCustomPose', e.target.value)}
                  placeholder="Ex: Girando com vestido ao vento"
                  className="flex-1 rounded border border-[#2a2d3a] bg-[#23263a] px-1.5 py-0.5 text-[8px] text-[#ccc] placeholder-[#555] outline-none focus:border-[var(--canvas-accent)]"
                />
                <button
                  onClick={() => {
                    if (!newCustomPose.trim()) return;
                    const label = newCustomPose.trim().slice(0, 30);
                    if ([...batchPoses, ...customPoses].some((p) => p.label === label)) { toast.error('Pose já existe'); return; }
                    setNodeData(id, 'customPoses', [...customPoses, { label, prompt: newCustomPose.trim() }]);
                    setNodeData(id, 'selectedPoses', [...selectedPoses, label]);
                    setNodeData(id, 'newCustomPose', '');
                    toast.success('Pose adicionada!');
                  }}
                  className="rounded bg-[var(--canvas-accent)] px-1.5 py-0.5 text-[8px] font-bold text-black hover:opacity-90"
                >
                  +
                </button>
              </div>
            </div>
            {selectedPoses.length > 0 && (
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[8px] text-[#666]">{selectedPoses.length} poses × 5 créd. = <span className="text-[var(--canvas-accent)]">{selectedPoses.length * 5} créd.</span></span>
                <button
                  onClick={handleBatchPoses}
                  disabled={loading || !sourceImageUrl}
                  className="rounded bg-[var(--canvas-accent)] px-2 py-0.5 text-[8px] font-bold text-black hover:opacity-90 disabled:opacity-40 transition-opacity"
                >
                  ⚡ Gerar {selectedPoses.length} poses
                </button>
              </div>
            )}
          </div>
        )}

        {loading && batchProgress && (
          <div className="mt-1 flex items-center gap-1 text-[10px] text-[var(--canvas-accent)]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--canvas-accent)] animate-pulse" />
            {batchProgress}
          </div>
        )}

        <GenerateButton
          label="✨ Editar 1 imagem"
          loading={loading}
          disabled={!sourceImageUrl || !selectedAction}
          onClick={handleEdit}
        />
        <div className="mt-1 text-right text-[9px] text-[#555]">
          {references.length > 0 ? `${references.length * 5} créditos (${references.length} imgs)` : '5 créditos'}
        </div>
      </NodeShell>

      {lightboxOpen && lightboxSrc && (
        <ImageLightbox src={lightboxSrc} alt="Preview" onClose={() => setLightboxOpen(false)} />
      )}
    </>
  );
};

export default EditarImagemNode;
